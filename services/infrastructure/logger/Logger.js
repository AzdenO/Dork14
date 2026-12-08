/**
 * @module Logger
 * @description Project wide logging module, should be instantiated as a singleton and passed to all modules.
 * The intended purpose is to replace console.log() statements with a logger such as this that can save logs to
 * a file, send them as messages or events, and more.
 * @author AzdenO
 * @version 0.3
 */
//import libraries
import DorkTime from "../../utilities/time/Time.js"
import {genCode} from "../../utilities/random/RandomGenerator.js"

//declare globals
let sessionID = null;
let ServerBus = null;
let ResourceManager = null;

//declare module enums or constants
let Flags = {
    ERROR: "error",
    WARN: "warning",
    DEBUG: "debug",
    INFO: "info",
}
///////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function init
 * @description complete the main block of module initialisation.
 */
function init(bus,resources){
    ServerBus = bus;
    ResourceManager = resources;
    //generate the ID of this run cycle
    sessionID = DorkTime.now("date-time:loose")+"-"+genCode(10);

    //create this sessions log file
    ResourceManager.createFile(sessionID,ResourceManager.getLoggerConfig().logDir);
}
///////////////////////////////////////////////////////////////////////////////////////////////////
function log(service,message,flag){

    if(!Flags.hasOwnProperty(flag)){
        throw new Error()
    }
    //format log message
    const string = `${DorkTime.now("time-only:strict")}[${service}/${Flags[flag]}]: ${message}`

    //The following conditional check not only whether the specific configuration for flags
    //is set to true or false, but also checks if the global emit, capture and stdout flags are true.
    //this allows behaviour to be switched for all log types easily, instead of having to change the specific
    //flag in each INFO/WARN/ERROR/DEBUG configs

    //if the config directs the logger to capture logs with this flag
    if(ResourceManager.getLoggerConfig().flagConf[flag].capture && ResourceManager.getLoggerConfig().capture){
        ResourceManager.appendToFile(`${ResourceManager.getLoggerConfig().logDir}\\${sessionID}.txt`,string)
    }

    //if the config directs the logger to also send log messages to standard output
    if(ResourceManager.getLoggerConfig().stdout){
        console.log(string);
    }

    //if the config directs the logger to emit logs with this flag
    if(ResourceManager.getLoggerConfig().flagConf[flag].emit && ResourceManager.getLoggerConfig().emit){
        ServerBus.emit("log-event",string);
    }

}
///////////////////////////////////////////////////////////////////////////////////////////////////
export default{
    init,
    log
}