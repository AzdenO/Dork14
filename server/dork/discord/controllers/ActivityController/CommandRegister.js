/**
 * @module CommandRegister
 * @description Module concerning storage, configuration and construction of commands a specific controller wishes the bot to use.
 * Exports a single command loadCommands() taking the command constructor discord abstract as an argument. This register concerns commands
 * warranted by the InactivityController module
 * @author AzdenO
 */
//imports
import Commands from "./Commands.json" with {type: "json"}

//define globals
let Generator;
let Log;
let SERVICENAME = "Activity Management Command Register";

/////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function loadCommands
 * @Description Function to load commands onto the discord bot, utilising the command generator abstract to generate and then load the commands onto the bot
 * @param {CommandGeneration} CommandGenerator
 * @param {Log} log Logging function
 * @param {[{Name: string, Value: string}]} games A list of game objects with the name of the game and its associated key value
 * @return {Promise<{commandName: String, Success: boolean}>[]} Object list detailing upload state of all commands
 */
function loadCommands(CommandGenerator, log, games, activities){
    Generator = CommandGenerator;
    Log = log;
    Log(SERVICENAME, "Generating game option commands...","INFO");
    loadGameOptionCommands(games);
    Log(SERVICENAME, "Generating user option commands...","INFO");
    loadUserOptionCommands();
    Log(SERVICENAME, "Generating dynamic controller commands...","INFO");
    loadRemovePlayer(activities)
}
////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function loadStringOptionCommands
 * @description Load any string option commands in the related commands.json
 */
function loadGameOptionCommands(games){

    for(let command of Commands.gameOptionCommands){
        let result = Generator.generateStringOptionCommand(
            command.name,
            command.description,
            command.required,
            command.optionName,
            command.optionDescription,
            games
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
/////////////////////////////////////////////////////////////////////////////////////////////////////////
async function loadRemovePlayer(activityList, update=false){
    let command = Commands.dynamicCommands.remPlayer
    let options = []
    for(const activity of activityList){
        options.push({
            name: activity,
            value: activity
        })
    }

    let result = Generator.generateStringOptionCommand(
        command.name,
        command.description,
        true,
        command.optionName,
        command.optionDescription,
        options,
        !update
    )
    if(update){
        let res = await Generator.updateCommand(result, command.name)
    }

}
////////////////////////////////////////////////////////////////////////////////////////////////////////
export default{
    loadCommands,
    loadRemovePlayer
}