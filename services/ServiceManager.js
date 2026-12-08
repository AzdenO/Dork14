/**
 * @module ServiceManager
 * @description The main encapsulating module which loads, initialises and manages all Skill Issues services.
 * This not only includes services but server infrastructure libraries too such as database modules, security
 * and anything else
 * @author AzdenO
 */
///////////////////////////////////////////////////////////////////////////////////////

//service imports


//infrastructure imports
import DatabaseManager from './infrastructure/database/DatabaseAccess.js'
import SecurityManager from './infrastructure/security/SecurityManager.js'

//global declarations
const SERVICE_NAME = "Service Manager";
let Logger = null;
let Config;
let Resources = null;
let Services = {};//collection of all server services and infrastructure
let ServerBus;
///////////////////////////////////////////////////////////////////////////////////////
/**
 * @function init
 * @description The first function to call on the module, loads, injects dependencies and initialises
 * all services and infrastructure modules
 * @param {(service: string, message: string, flag:string)=> void} logger A function that replaces standard
 * console.log calls for a more comprehensive logging infrastructure
 * @param {Object} resources Object exported by the resource manager, stored as a global in this module
 */
async function init(logger,resources,bus){
    Services.Logger = logger;
    Services.Resources = resources;
    Config = Services.Resources.getServiceManagerConfig()
    ServerBus = bus;
    Services.Logger(SERVICE_NAME,"Beginning Initialisation","INFO");
    await load();
}
////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function load
 * @description Function called after init() to initialise all modules under its perview, injecting dependencies
 * and performing any other necessary logic for service startup
 */
async function load(){
    Services.Logger(SERVICE_NAME,"Service and infrastructure load commencing...","INFO");

    try{

        //init database manager
        await DatabaseManager.init(Services.Logger,Services.Resources);
        Services.Database = DatabaseManager;
        Services.Logger(SERVICE_NAME,"Initialised Database Manager","INFO");
        //init security manager
        SecurityManager.init(Services.Resources,DatabaseManager,Services.Logger)
        Services.Security = SecurityManager;
        Services.Logger(SERVICE_NAME,"Initialised Security Manager","INFO");




    }catch (e) {
        Services.Logger(SERVICE_NAME,"A service failed to initialise"+e.stack,"ERROR");
        if(Config.flags.exitOnLoadFailure){
            Services.Logger(SERVICE_NAME, "Service initialisation failure requires process exit","WARN");
            process.exit(-1);
        }
    }
}
////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function getDatabaseManager
 * @description getter function
 */
function getDatabaseManager(){
    return Services.Database;
}
////////////////////////////////////////////////////////////////////////////////////////
function getLogger(){
    return Services.Logger;
}
////////////////////////////////////////////////////////////////////////////////////////
function getResourceManager(){
    return Services.Resources;
}
////////////////////////////////////////////////////////////////////////////////////////
function getSecurityService(){
    return Services.Security;
}
////////////////////////////////////////////////////////////////////////////////////////
export default{
    init,
    load,
    getDatabaseManager,
    getLogger,
    getResourceManager,
    getSecurityService
}