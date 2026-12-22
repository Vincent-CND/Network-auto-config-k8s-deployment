import type {
    Configuration_Create_Input
} from "../validations/schema";

const normalizeInterface = (value: string): string => {
    return value.trim().toLowerCase()
        .replace(/^fastethernet/, "fa")
        .replace(/^gigabitethernet/, "gi")
        .replace(/^tengigabitethernet/, "te")
        .replace(/^ethernet/, "eth");
};

export const checkConfigurationConflict = (
    current: Configuration_Create_Input,
    other: Configuration_Create_Input
): string[] => {

    const errors: string[] = [];


    // Case 1: Same VLAN ID but different VLAN names
    if (
        current.configurationType === "VLAN" &&
        other.configurationType === "VLAN"
    ) {
        if (
            current.parameters.vlanId === other.parameters.vlanId &&
            current.parameters.vlanName !== other.parameters.vlanName
        ) {
            errors.push(
                `VLAN ${current.parameters.vlanId} has conflicting names`
            );
        }
    }


    // Case 2: Access Port conflicts with Trunk Port
    if (
        (current.configurationType === "ACCESS_PORT" ||
         current.configurationType === "TRUNK_PORT") &&
        (other.configurationType === "ACCESS_PORT" ||
         other.configurationType === "TRUNK_PORT")
    ) {

        const conflictingInterfaces =
            current.parameters.interfaces.filter(port =>
                other.parameters.interfaces.some(
                    otherPort =>
                        normalizeInterface(port) ===
                        normalizeInterface(otherPort)
                )
            );

        if (
            current.configurationType !== other.configurationType &&
            conflictingInterfaces.length > 0
        ) {
            errors.push(
                `Access/Trunk conflict: ${conflictingInterfaces.join(", ")}`
            );
        }
    }

    return errors;
};