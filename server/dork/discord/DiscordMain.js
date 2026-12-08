/**
 * @module DiscordMain
 * @description Abstraction module that lays on top of the Discord.js node module
 * @author AzdenO
 */
//imports
import Discord from "discord.js";
import ControllerManager from "./controllers/ControllerManager.js";

//import Discord abstract modules
import Messager from "./abstracts/Messaging.js"
import Users from "./abstracts/Users.js"
import CommandGenerator from "./abstracts/CommandGeneration.js"
import InteractionProcessor from "./abstracts/InteractionProcessor.js";
import EmbedGenerator from "./abstracts/EmbedGeneration.js"
import ChannelWrapper from "./abstracts/ChannelWrapper.js";

//define module constants
let client = null
let Resources= null;
let ServiceManager= null;
let Log = null;
let ServerBus;
let SERVICENAME = "Discord Control"

//collating all abstract abstracts modules into a single object for easier injection into necessary modules
let DorkDiscord = {
    Messaging: Messager,
    Members: Users,
    CommandGenerator: CommandGenerator,
    InteractionProcessor: InteractionProcessor,
    EmbedGenerator: EmbedGenerator,
    ChannelWrapper: ChannelWrapper,
    MessageWrapper: null
}
/////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function init
 * @description general initialisation function
 * @param logger Logging function
 * @param resources Resources object, the central manager for accessing, updating or removing persistently stored local data
 * @param serviceManager Central manager for all services provided by dork, seperated from any discord logic
 * @returns {Promise<void>}
 */
async function init(logger, resources, serviceManager, bus){
    Log = logger;
    Resources = resources;
    ServiceManager = serviceManager;
    ServerBus = bus;
    Log(SERVICENAME,"Beginning main initialisation sequence","INFO");
    await generateClient();
    initAbstracts();
    await linkControllers();
    await uploadCommands();
}
/////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function generateClient
 * @description instantiate a Discord.js client object with the appropriate intents
 * @returns {Promise<void>}
 */
async function generateClient(){
    Log(SERVICENAME,"Generating gateway client","INFO");
    client = new Discord.Client({
        intents:[
            Discord.IntentsBitField.Flags.Guilds,
            Discord.IntentsBitField.Flags.GuildMembers,
            Discord.IntentsBitField.Flags.GuildMessages,
            Discord.IntentsBitField.Flags.MessageContent,
            Discord.IntentsBitField.Flags.GuildVoiceStates
        ]
    });
    for(let r = 0; r < 10;r++) {
        if(await connect()){
            return
        }else{
            Log(SERVICENAME,`Unable to establish connection, retry number ${r+1}`,"WARN")
        }
    }
    Log(SERVICENAME,`Unable to establish connection, out of retry attempts`,"ERROR");
    process.exit(-1)

}
/////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function connect
 * @description connect to the discord API gateway
 * @returns {Promise<void>}
 */
async function connect(){
    Log(SERVICENAME,"Connecting client to gateway","INFO");
    try{
        await client.login(process.env.TOKEN);
        await awaitReady();
        Log(SERVICENAME,"Successfully connected to the server","INFO");
        setAutoWarns();
        return true;
    }catch(e){
        Log(SERVICENAME,"Failed to connect to server:\n\t"+e.message,"ERROR");
        return false;
    }
}
/////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function linkControllers
 * @description Function to link incoming events to internal logic dispatching
 * @returns {Promise<void>}
 */
async function linkControllers(){
    Log(SERVICENAME, "Beginning controller initialisation sequence","INFO");
    await ControllerManager.initialiseControllers(client, Log,Resources, ServiceManager, DorkDiscord, Discord.Events);
}
/////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function initAbstracts
 * @description simple function to go through all discord abstracts, passing in the connected
 * client object as well as the logging function
 */
function initAbstracts(){
    Log(SERVICENAME, "Initialising abstraction modules", "INFO");
    Messager.init(Log, client, ServerBus, Resources)
    InteractionProcessor.init(Log, Resources);
    Users.init(client, Log)
    CommandGenerator.init(client, Log)
    EmbedGenerator.init(Log, Resources)
}
/////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function uploadCommands
 * @description Using the command generation module, upload all the commands in its buffer to discord
 * @returns {Promise<void>}
 */
async function uploadCommands(){
    Log(SERVICENAME, "Uploading commands buffer to discord","INFO");
    if(await CommandGenerator.linkCommands()){
        Log(SERVICENAME, "Command upload complete","INFO");
    }else{
        Log(SERVICENAME, "The command generator was unable to upload its buffer, exiting startup","ERROR");
        process.exit(-1);
    }
}
/////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function awaitReady
 * @description Function to wait for the client to establish a stable connection to the discord gateway
 * @author AzdenO
 */
async function awaitReady(){
    return new Promise((resolve)=>{
        if(client.isReady()){
            resolve();
        }else{
            client.once("clientReady",()=>resolve());
        }
    })
}
////////////////////////////////////////////////////////////////////////////////////////////////////////
function setAutoWarns(){
    client.on("error",(err)=>{
        Log(SERVICENAME,"Error detected:\n\t "+err.stack,"ERROR");
        Log(SERVICENAME,"Status "+client.ws.status,"WARN");
    });
    client.on("warn",(err)=>{
        Log(SERVICENAME,"Warning detected: "+err,"WARN");
        Log(SERVICENAME,"Status "+client.ws.status,"WARN");
    });
    client.on("debug",(err)=>{
        //Log(SERVICENAME,"Debug detected: "+err,"DEBUG");
    })
}
/////////////////////////////////////////////////////////////////////////////////////////////////////////
export default{
    init,
}