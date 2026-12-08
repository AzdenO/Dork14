/**
 * @module DocumentGenerator
 * @description Seperate module that seperates document schemas and generation for more maintainability
 * @author AzdenO
 */
import {genCode} from "../../../utilities/random/RandomGenerator.js"

////////////////////////////////////////////////////////////////////////////////////////////
function generateUserMain(discordID, permissionLevel){
    return{
        SkillID: genCode(16),
        DiscordID: discordID,
        permissions: {
            level: permissionLevel,
        }
    }
}
///////////////////////////////////////////////////////////////////////////////////////////
export default {
    generateUserMain
}