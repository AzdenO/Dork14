/**
 * @module SecurityManager
 * @description Bot security service. Provides verification and permission infrastructure to verify actions before a controller performs any resultant operations
 * @author AzdenO
 */

//define globals
let Database = null;
let Log;
let Resources;
let SERVICENAME = "Security Manager";
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function init
 * @description initialise the security service
 * @returns {Promise<void>}
 */
function init(resources, database, log){
    Log = log;
    Resources = resources;
    Database = database;
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function verifyPermissionLevel
 * @description Verify a user has the appropriate permission level to access a service, command or bot function. Permission levels are described by
 * int32 values, with the lower the value being equal to higher access privilege
 * @param {{idval: String, idType: "discord" | "skill"}} ident Identification object with id value and id type
 * @param {number} expectedLevel the expected permission level
 * @returns {Promise<boolean | null>} boolean to indicate permission truth or null if verification failed
 */
async function verifyPermissionLevel(ident, expectedLevel){
    Log(SERVICENAME, "Verifying permission level","INFO")
    let permissionLevel = await Database.fetchUserPermissionLevel(ident.idval);
    if(permissionLevel !== null){
        if(expectedLevel >= permissionLevel){
            Log(SERVICENAME, "Permission level verified, user has appropriate permissions","INFO")
            return true;
        }else{
            Log(SERVICENAME, "User does not have appropriate permissions for required operation","WARN")
            return false;
        }
    }else{
        Log(SERVICENAME, "Unable to verify permission level of user","ERROR")
        return null
    }
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export default{
    init,
    verifyPermissionLevel,
}