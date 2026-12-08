import fs from "node:fs"
/**
 * @class Resources
 * @description Singleton object passed to necessary components that on instantiation, loads all necessary resources
 * and provides them where necessary
 * @author AzdenO
 * @version 0.1
 */
/////////////////////////////////////////////////////////////////////////////////////////

export default class Resources {

    /////////////////////////////////////////////////////////////////////////////////////
    /**
     * @constructor
     * @description Loads all resources and stores them as object attributes
     */
    constructor(){
        this.config = this.loadResourceConfig();
        for(let resource of this.config.resources){
            this[(resource.split(".")[0])] = this.loadResources(resource);
        }
        for(let config of this.config.configs){
            this[(config.split(".")[0])] = this.loadConfigs(config);
        }
    }
    /////////////////////////////////////////////////////////////////////////////////////
    /**
     * @function assignLogger
     * @description Function to pass in to this class the custom logging function utilised throughout the
     * server. Due to initialisation factors, a singleton of this class must be instantiated before the logger
     * can be, therefore once the logger is initialised, we can then pass a reference to it in here and assign
     * it as a property
     */
    assignLogger(logger){
        this.log = logger;
    }
    /////////////////////////////////////////////////////////////////////////////////////
    loadResourceConfig(){
        return JSON.parse(fs.readFileSync("./config/resourceConfig.json","utf-8"));
    }
    ////////////////////////////////////////////////////////////////////////////////////
    loadResources(filename){
        return JSON.parse(fs.readFileSync(this.config.resourceDir+filename,"utf-8"))
    }
    ////////////////////////////////////////////////////////////////////////////////////
    loadConfigs(filename){
        return JSON.parse(fs.readFileSync(this.config.configDir+filename,"utf-8"))
    }
    ///////////////////////////////////////////////////////////////////////////////////
    getLoggerConfig(){
        return this.loggerConfig;
    }
    ///////////////////////////////////////////////////////////////////////////////////
    getDatabaseConfig(){
        return this.databaseConfig;
    }
    ///////////////////////////////////////////////////////////////////////////////////
    getServiceManagerConfig(){
        return this.servicemanagerConfig;
    }
    ///////////////////////////////////////////////////////////////////////////////////
    getInactivityConfig(){
        return this.inactivityConfig;
    }
    ///////////////////////////////////////////////////////////////////////////////////
    getMessagingConfig(){
        return this.messagingConfig;
    }
    ///////////////////////////////////////////////////////////////////////////////////
    getWelcomingConfig(){
        return this.newMemberConfig
    }
    ///////////////////////////////////////////////////////////////////////////////////
    getStandardInteractionReplies(){
        return this.standardInteractionReplies;
    }
    ///////////////////////////////////////////////////////////////////////////////////
    getEmbedConfig(){
        return this.embedConfig
    }
    ///////////////////////////////////////////////////////////////////////////////////
    getActivityConfig(){
        return this.ActivityConfig
    }
    ///////////////////////////////////////////////////////////////////////////////////
    /**
     * @function overWriteConfig
     * @description If a controller, service or module makes changes to its config, it can call this function to write the changes to persistent storage
     * @param {"inactivity" | "database" | "logger" | "servicemanager" | "security" | "messaging" | "welcoming" | "activity"} config Config identifier
     * @returns {boolean} boolean success indicator
     */
    overWriteConfig(config){
        let configFile;
        let configProp;
        switch(config){
            case "servicemanager":
                configFile = "./servicemanagerConfig.json";
                configProp = "servicemanagerConfig";
                break;
            case "inactivity":
                configFile = "./inactivityConfig.json";
                configProp = "inactivityConfig";
                break;
            case "database":
                configFile = "./databaseConfig.json";
                configProp = "databaseConfig";
                break;
            case "logger":
                configFile = "./loggerConfig.json";
                configProp = "loggerConfig";
                break;
            case "messaging":
                configFile = "./messagingConfig.json";
                configProp = "messagingConfig";
                break;
            case "welcoming":
                configFile = "./newMemberConfig.json";
                configProp = "newMemberConfig";
                break;
            case "activity":
                configFile = "./ActivityConfig.json";
                configProp = "ActivityConfig";
                break;
            default:
                return false;
        }
        fs.writeFileSync(`${this.config.configDir}${configFile}`,JSON.stringify(this[configProp], null, 2), (err)=>{
            return false
        })
        return true
    }
    ///////////////////////////////////////////////////////////////////////////////////
    createFile(filename,dirpath){
        fs.writeFileSync(dirpath+"\\"+filename+".txt","",(err)=>{

        });
    }
    ///////////////////////////////////////////////////////////////////////////////////
    appendToFile(path,line){
        fs.appendFileSync(path,line,(err)=>{

        });
    }
    ///////////////////////////////////////////////////////////////////////////////////


}