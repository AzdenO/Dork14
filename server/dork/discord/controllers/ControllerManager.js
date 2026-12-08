/**
 * @module ControllerManager
 * @description Module dealing with initialising event controllers and linking their actions to the main
 * discord client instance
 * @author AzdenO
 */
//general imports
import {Events} from "discord.js"

//controller imports
import NewMemberController from "./WelcomeController/NewMemberController.js"
import InactivityController from "./InActivityController/InActivityController.js"
import ActivityController from "./ActivityController/ActivityManagerController.js"

//define constants
let Client = null;
let Log = null;
let Resources = null;
let SERVICENAME = "Controller Initialisation";
/////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function initialiseControllers
 * @description initialise each logical partition of controllers with necessary dependencies and link these
 * @param client
 * @param logger
 * @param resources
 * @param serviceManager
 * @param dorkDiscord
 */
async function initialiseControllers(client, logger, resources, serviceManager, dorkDiscord, events){
    Log = logger;
    Client = client;
    Resources = resources;

    Log(SERVICENAME, "Initialising {NEWMEMBERCONTROLLER}", "INFO")
    NewMemberController.init(resources, client, logger, serviceManager, events, dorkDiscord);

    Log(SERVICENAME, "Initialising {INACTIVITYCONTROLLER}", "INFO")
    await InactivityController.init(resources, client, logger, serviceManager, events, dorkDiscord);

    Log(SERVICENAME, "Initialising {ACTIVITYCONTROLLER}", "INFO")
    await ActivityController.init(resources, client, logger, serviceManager, events, dorkDiscord)
}
/////////////////////////////////////////////////////////////////////////////////////////////////////////
export default {
    initialiseControllers
}