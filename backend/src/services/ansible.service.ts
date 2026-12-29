import { execFile } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { isIPv4 } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { decryptPassword } from "../utils/encryption";
import type { Configuration_Create_Input } from "../validations/schema";

const run = promisify(execFile);

type Device = {
    ipAddress: string;
    sshPort: number;
    sshUsername: string;
    sshPasswordEncrypted: string;
    platform: string;
};

type IosTask = { lines: string[]; parents?: string[] };

export function iosTasks(config: Configuration_Create_Input): IosTask[] {
    const { configurationType, parameters: p } = config;
    switch (configurationType) {
        case "VLAN":
            return [{ parents: [`vlan ${p.vlanId}`], lines: [`name ${p.vlanName}`] }];
        case "ACCESS_PORT":
            return p.interfaces.map(port => ({
                parents: [`interface ${port}`],
                lines: ["switchport mode access", `switchport access vlan ${p.vlanId}`]
            }));
        case "TRUNK_PORT":
            return p.interfaces.map(port => ({
                parents: [`interface ${port}`],
                lines: [
                    "switchport mode trunk",
                    `switchport trunk allowed vlan ${p.allowedVlans.join(",")}`,
                    ...(p.nativeVlan ? [`switchport trunk native vlan ${p.nativeVlan}`] : [])
                ]
            }));
        case "DHCP": {
            const tasks: IosTask[] = [];
            if (p.excludedAddresses?.length) {
                tasks.push({ lines: p.excludedAddresses.map(ip => `ip dhcp excluded-address ${ip}`) });
            }
            tasks.push({
                parents: [`ip dhcp pool ${p.poolName}`],
                lines: [
                    `network ${p.network} ${p.subnetMask}`,
                    `default-router ${p.gateway}`,
                    `dns-server ${p.dnsServer}`
                ]
            });
            return tasks;
        }
        case "OSPF":
            return [{
                parents: [`router ospf ${p.processId}`],
                lines: p.networks.map(n => `network ${n.network} ${n.wildcard} area ${n.area}`)
            }];
        case "NTP":
            return [{ lines: [`ntp server ${p.server}`] }];
    }
}

export type ExecutionResult = {
    status: "SUCCESS" | "FAILED";
    stdout: string | null;
    stderr: string | null;
};

export async function executeAnsible(device: Device, config: Configuration_Create_Input): Promise<ExecutionResult> {
    const failed = (stderr: string): ExecutionResult => ({ status: "FAILED", stdout: null, stderr });
    if (device.platform !== "cisco.ios.ios" || !isIPv4(device.ipAddress)) {
        return failed("Expected a Cisco IOS device with an IPv4 address");
    }

    // Only schema-validated IOS parameters enter the playbook. Credentials stay out
    // of process arguments, files, application responses and execution logs.
    const playbook = [{
        hosts: "target",
        gather_facts: false,
        connection: "ansible.netcommon.network_cli",
        vars: {
            ansible_network_os: "cisco.ios.ios",
            ansible_host: device.ipAddress,
            ansible_port: device.sshPort,
            ansible_user: "{{ lookup('ansible.builtin.env', 'DEVICE_USER') }}",
            ansible_password: "{{ lookup('ansible.builtin.env', 'DEVICE_PASSWORD') }}"
        },
        tasks: iosTasks(config).map(task => ({ "cisco.ios.ios_config": task, no_log: true }))
    }];

    let password: string;
    try {
        password = decryptPassword(device.sshPasswordEncrypted);
    } catch {
        return failed("Could not decrypt device credentials");
    }

    const cwd = await mkdtemp(join(tmpdir(), "deployment-"));
    try {
        await writeFile(join(cwd, "play.yml"), JSON.stringify(playbook), { mode: 0o600 });
        const { stdout } = await run("ansible-playbook", ["-i", "target,", "play.yml"], {
            cwd, timeout: 90_000, maxBuffer: 256 * 1024,
            env: {
                PATH: process.env.PATH, HOME: process.env.HOME, LANG: "C.UTF-8",
                ANSIBLE_NOCOLOR: "1", ANSIBLE_HOST_KEY_CHECKING: "True",
                ANSIBLE_PERSISTENT_CONTROL_PATH_DIR: cwd,
                DEVICE_USER: device.sshUsername, DEVICE_PASSWORD: password
            }
        });
        // Ansible can exit zero with no matching hosts. Require a real task recap.
        const recap = stdout.match(/^target\s*:\s*ok=[1-9]\d*\s+changed=\d+\s+unreachable=0\s+failed=0\b/m);
        if (!recap) return failed("Missing successful Ansible task recap");
        return { status: "SUCCESS", stdout: recap[0], stderr: null };
    } catch (error) {
        if (error instanceof Error && "killed" in error && error.killed) return failed("Ansible timed out");
        const code = error instanceof Error && "code" in error ? error.code : undefined;
        if (code === "ENOENT") return failed("ansible-playbook not found");
        return failed(typeof code === "number" ? `Ansible exited with code ${code}` : "Ansible execution failed");
    } finally {
        await rm(cwd, { recursive: true, force: true });
    }
}
