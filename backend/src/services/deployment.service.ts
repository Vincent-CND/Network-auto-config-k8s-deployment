import { z } from "zod";
import { db } from "../prisma/db";
import {
    configurationCreateSchema,
    type Configuration_Create_Input,
    type DeploymentHistoryQuery,
    type Deployment_Create_Input
} from "../validations/schema";
import { validateConfigurationBatch } from "./configuration.service";
import { executeAnsible, type ExecutionResult } from "./ansible.service";

const priority: Record<Configuration_Create_Input["configurationType"], number> = {
    VLAN: 1, ACCESS_PORT: 2, TRUNK_PORT: 3, DHCP: 4, OSPF: 5, NTP: 6
};

function deploymentStatus(successes: number, total: number) {
    if (successes === 0) return "FAILED";
    return successes === total ? "SUCCESS" : "PARTIAL_SUCCESS";
}

async function prepareDeployments(networkId: number, userId: number, data: Deployment_Create_Input) {
    return db.transaction(async tx => {
        // Steps 1–5. Validate ownership, configurations, targets, active devices
        // and conflicts again, even if the user previously called /validate.
        const batch = await validateConfigurationBatch(tx.orm, networkId, userId, data);
        if (!batch) return { kind: "NOT_FOUND" } as const;
        if (!batch.validation.valid) return { kind: "INVALID", validation: batch.validation } as const;

        const deviceIds = [...new Set(batch.targets.map(target => target.deviceId))];
        const devices = await tx.orm.public.Devices
            .select("id", "hostname", "deviceType", "ipAddress", "platform", "sshPort",
                "sshUsername", "sshPasswordEncrypted")
            .where({ networkId })
            .where(d => d.id.in(deviceIds))
            .where(d => d.deletedAt.isNull())
            .all();
        const devicesById = new Map(devices.map(device => [device.id, device]));

        // Step 6. Use the configuration ID to break ties within each type.
        const ordered = batch.configurations.map(row => {
            const deviceIds = batch.targets.filter(t => t.configurationId === row.id)
                .map(t => t.deviceId).sort((a, b) => a - b);
            const config = configurationCreateSchema.parse({
                name: row.name, configurationType: row.configurationType,
                parameters: row.parameters, deviceIds
            });
            return { row, config };
        }).sort((a, b) => priority[a.config.configurationType] - priority[b.config.configurationType]
            || a.row.id - b.row.id);

        // Steps 7–8. Commit the entire batch before making any network calls.
        const jobs = [];
        for (const { row, config } of ordered) {
            const deployment = await tx.orm.public.Deployments.create({
                configurationId: row.id,
                requestedBy: userId,
                configurationSnapshot: {
                    id: row.id, networkId, name: config.name, configurationType: config.configurationType,
                    parameters: row.parameters, deviceIds: config.deviceIds
                }
            });
            const tasks = [];
            for (const deviceId of config.deviceIds) {
                const device = devicesById.get(deviceId);
                if (!device) throw new Error("Missing validated device");
                const { id, hostname, deviceType, ipAddress, platform, sshPort } = device;
                const result = await tx.orm.public.DeploymentResults.create({
                    deploymentId: deployment.id,
                    deviceId,
                    deviceSnapshot: { id, networkId, hostname, deviceType, ipAddress, platform, sshPort },
                    appliedParameters: row.parameters
                });
                tasks.push({ resultId: result.id, device });
            }
            jobs.push({ id: deployment.id, configurationId: row.id, config, tasks });
        }
        return { kind: "READY", jobs } as const;
    }, { isolationLevel: "RepeatableRead" });
}

export async function postDeployService(networkId: number, userId: number, data: Deployment_Create_Input) {
    const prepared = await prepareDeployments(networkId, userId, data);
    if (prepared.kind !== "READY") return prepared;

    // Steps 9–10. Ansible runs outside the transaction. Record each device's
    // outcome immediately so a failed host doesn't erase other hosts' results.
    const deployments = [];
    for (const job of prepared.jobs) {
        const deployment = db.orm.public.Deployments.where({ id: job.id });
        await deployment.update({ status: "RUNNING", startedAt: new Date() });

        const results = [];
        for (const { resultId, device } of job.tasks) {
            const result = db.orm.public.DeploymentResults.where({ id: resultId });
            await result.update({ status: "RUNNING", startedAt: new Date() });
            let outcome: ExecutionResult;
            try {
                outcome = await executeAnsible(device, job.config);
            } catch {
                outcome = { status: "FAILED", stdout: null, stderr: "Could not run Ansible" };
            }
            await result.update({ ...outcome, finishedAt: new Date() });
            results.push({ id: resultId, deviceId: device.id, status: outcome.status, error: outcome.stderr });
        }

        const successes = results.filter(r => r.status === "SUCCESS").length;
        const status = deploymentStatus(successes, results.length);
        await deployment.update({ status, finishedAt: new Date() });
        deployments.push({ id: job.id, configurationId: job.configurationId, status, results });
    }

    return { kind: "COMPLETED", deployments } as const;
}

// Chỉ lấy tên và loại cấu hình từ bản lưu lúc deploy. Tham số chi tiết nằm ở GET /deployments/:id.
const snapshotSummary = z.object({ name: z.string(), configurationType: z.string() });

// GET /networks/:netId/deployments
export async function getNetworkDeploymentsService(
    networkId: number, userId: number, filters: DeploymentHistoryQuery = {}
) {
    // 1. Kiểm tra chủ sở hữu trước khi đọc bất kỳ thông tin lịch sử nào.
    const network = await db.orm.public.Networks
        .where({ id: networkId, userId })
        .select("id")
        .first();
    if (!network) return null;

    // 2. Mỗi deployment thuộc một configuration. Lọc qua configuration để chỉ lấy network đã chọn.
    let query = db.orm.public.Deployments.where(deployment =>
        deployment.configuration.some(config => config.networkId.eq(networkId))
    );
    const { configurationId, status, from, page, pageSize } = filters;
    if (configurationId) query = query.where({ configurationId });
    if (status) query = query.where({ status });
    if (from) query = query.where(deployment => deployment.createdAt.gte(from));

    // 3. Sắp xếp trước khi phân trang. Các deployment tạo cùng lúc được xếp theo ID.
    let rows = query
        .select("id", "configurationId", "configurationSnapshot", "requestedBy", "status",
            "createdAt", "startedAt", "finishedAt")
        .include("users", user => user.select("username"))
        .include("deploymentResults", results => results.count())
        .orderBy([d => d.createdAt.desc(), d => d.id.desc()]);

    // Nếu không yêu cầu phân trang, giữ nguyên cách trả danh sách của API cũ.
    let pagination;
    if (page || pageSize) {
        const currentPage = page ?? 1;
        const size = pageSize ?? 10;
        const { total } = await query.aggregate(a => ({ total: a.count() }));
        pagination = { page: currentPage, pageSize: size, total };
        rows = rows.offset((currentPage - 1) * size).limit(size);
    }

    // 4. Dùng tên cấu hình tại thời điểm triển khai, kể cả khi cấu hình đã được đổi tên.
    const records = await rows.all();
    const deployments = records.map(record => {
        const { configurationSnapshot, users, deploymentResults, ...deployment } = record;
        const snapshot = snapshotSummary.safeParse(configurationSnapshot);
        return {
            ...deployment,
            configurationName: snapshot.data?.name ?? `Configuration #${record.configurationId}`,
            configurationType: snapshot.data?.configurationType ?? null,
            requestedByName: users?.username ?? `User #${record.requestedBy}`,
            deviceCount: deploymentResults
        };
    });
    return { deployments, pagination };
}

// GET /deployments/:id
export async function getDeploymentStatusService(deploymentId: number, userId: number) {
    // URL chỉ có deploymentId. Để xác định chủ sở hữu, ta đi theo quan hệ
    // deployment → configuration → network và so sánh network.userId với userId từ token.
    // first() trả về null nếu không tìm thấy hoặc người dùng không có quyền xem.
    return db.orm.public.Deployments
        .where({ id: deploymentId })
        .where(deployment => deployment.configuration.some(
            config => config.network.some(network => network.userId.eq(userId))
        ))
        .select("id", "configurationId", "requestedBy", "status", "createdAt", "startedAt",
            "finishedAt", "configurationSnapshot")
        .first();
}

// GET /deployments/:id/results
export async function getDeploymentResultsService(deploymentId: number, userId: number) {
    // Bước 1. Dùng lại phần kiểm tra quyền của route xem trạng thái.
    const deployment = await getDeploymentStatusService(deploymentId, userId);
    if (!deployment) return null;

    // Bước 2. Một deployment có thể chạy trên nhiều thiết bị.
    // Mỗi dòng là kết quả của một thiết bị tại thời điểm triển khai.
    return db.orm.public.DeploymentResults
        .where({ deploymentId })
        .select("id", "deploymentId", "deviceId", "deviceSnapshot", "appliedParameters",
            "status", "stdout", "stderr", "startedAt", "finishedAt")
        .orderBy(result => result.deviceId.asc())
        .all();
}
