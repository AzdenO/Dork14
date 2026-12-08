/**
 * @module CommandRegister
 * @description Module concerning storage, configuration and construction of commands a specific controller wishes the bot to use.
 * Exports a single command loadCommands() taking the command constructor discord abstract as an argument. This register concerns commands
 * warranted by the InactivityController module
 * @author AzdenO
 */
//imports
import Commands from "./Commands.json" with {type: "json"}

import { readFile } from "node:fs/promises";



//define globals
let Generator;
let Log;
let SERVICENAME = "Inactivity Command Register";

/////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function loadCommands
 * @Description Function to load commands onto the discord bot, utilising the command generator abstract to generate and then load the commands onto the bot
 * @param {CommandGeneration} CommandGenerator
 * @param {Log} log Logging function
 * @param {{exemptionList:{name: String, value: String}[], analysisList:{name: String, value: String}[]}} data Dynamic configuration data collection
 * @return {Promise<{commandName: String, Success: boolean}>[]} Object list detailing upload state of all commands
 */
function loadCommands(CommandGenerator, log, data){
    Generator = CommandGenerator;
    Log = log;
    Log(SERVICENAME, "Generating string option commands...","INFO");
    loadStringOptionCommands();
    Log(SERVICENAME, "Generating simple commands...","INFO");
    loadSingleCommands();
    Log(SERVICENAME, "Generating user option commands...","INFO");
    loadUserOptionCommands();
    Log(SERVICENAME, "Generating channel option commands...","INFO");
    loadChannelOptionCommands();
    Log(SERVICENAME, "Generating dynamic controller commands...","INFO");
    loadDynamicCommands(data);
}
////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function loadStringOptionCommands
 * @description Load any string option commands in the related commands.json
 */
function loadStringOptionCommands(){

    for(let command of Commands.StringOptionCommands){
        let result = Generator.generateStringOptionCommand(
            command.name,
            command.description,
            command.optionRequired,
            command.optionName,
            command.optionDescription,
            command.options
        )
    }
}
////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function loadSingleCommands
 * @description load commands that have no options or sub commands
 */
function loadSingleCommands(){
    for(let command of Commands.singleCommands){
        let result = Generator.generateSimpleCommand(
            command.name,
            command.description
        )
    }

}
////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function loadUserOptionCommands
 * @description load all commands that use the user option
 */
function loadUserOptionCommands(){
    for(let command of Commands.userOptionCommands){
        let result = Generator.generateUserOptionCommand(
            command.name,
            command.description,
            command.required,
            command.optionName,
            command.optionDescription

        )
    }
}
////////////////////////////////////////////////////////////////////////////////////////////////////////
function loadChannelOptionCommands(){
    for(let command of Commands.channelOptionCommands){
        let result = Generator.generateChannelOptionCommand(
            command.name,
            command.description,
            command.optionName,
            command.optionDescription,
            command.required
        )
    }
}
////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function loadDynamicCommands
 * @description Load commands that require dynamic data as string options.
 * @param {{exemptionList:{name: String, value: String}, analysisList:{name: String, value: String}}} data Dynamic configuration data collection
 */
async function loadDynamicCommands(data){
    Log(SERVICENAME, "Loading {remove_exemption}...","INFO");
    loadRemoveExemption(data.exemptionList)

}
////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function loadRemoveExemption
 * @description Load the dynamic command that removes a member from the list of purge exemptions. This function can be called to update the command
 * @param {{name: String, value: String}[]} exemptionList A list of objects containing the members name as the name and their id as the value
 * @param {boolean} update indicator for whether this is a call to update an the existing command instance or to create the command at startup
 *
 */
async function loadRemoveExemption(exemptionList, update=false){
    let command = Commands.dynamicCommands.remove_exemption

    let result = Generator.generateStringOptionCommand(
        command.name,
        command.description,
        true,
        command.optionName,
        command.optionDescription,
        exemptionList,
        !update
    )
    if(update){
        let res = await Generator.updateCommand(result, command.name)
        return res;
    }else{
        return true;
    }
}
export default{
    loadCommands,
    loadRemoveExemption,
}
