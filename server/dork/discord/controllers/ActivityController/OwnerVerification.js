/**
 * @module OwnerVerification
 * @description module dealing directly with verifying activity owners for certain protected activity interactions
 * @author AzdenO
 */
let DatabaseAccess;
let SecurityService;
let Log;
let SERVICENAME = "Activity Request Verification"
let RequestPermissionLevel = 2

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function injectRequirements
 * @description inject the database access module and logging function
 * @param Database
 * @param Security
 * @param log
 */
function injectRequirements(Database,Security ,log){
    Log = log;
    DatabaseAccess = Database;
    SecurityService = Security;
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function verifyActivityRequest
 * @description verify that a protected activity interaction originates either from the owner of the activity or from a user
 * with moderator permission levels
 * @param {String} actid The ID of the activity to verify ownership of
 * @param {String} caller The Discord ID of the user making the request
 * @returns {Promise<1 | 0 | 2>} returns one for verified, 0 for not verified, and 2 for error
 */
async function verifyActivityRequest(actid, caller, override = false){
    if(!override){
        Log(SERVICENAME, `Verifying permissions for activity with ID ${actid} and caller ${caller}`, "INFO");
        let activity = await DatabaseAccess.getActivity(actid);
        if(activity){
            if(activity.owner !== caller || activity.owner !== process.env.BOTID){
                Log(SERVICENAME, "Caller is not activity owner, checking permission level...","WARN");
                if(await SecurityService.verifyPermissionLevel({idval: caller, idType:"discord"}, RequestPermissionLevel)){
                    Log(SERVICENAME, "Caller has appropriate permissions for request","INFO")
                    return 1
                }else{
                    Log(SERVICENAME, `Caller with ID ${caller} does not have appropriate permissions`,"WARN");
                    return 0;
                }
            }else{
                Log(SERVICENAME, "Caller is activity owner, request verified","INFO")
                return 1
            }
        }else{
            Log(SERVICENAME, "Database could not provide document", "ERROR");
            return 2
        }
    }else{
        return 1
    }
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export default{
    verifyActivityRequest,
    injectRequirements,
}