/**
 * @module GameDirectory
 * @description A module storing information on all games the server associates with. Module is STATIC and can be imported
 * directly, is not loaded by the service manager
 * @author AzdenO
 */

import Games from "../../../assets/json/Games.json" with {type: "json"}

////////////////////////////////////////////////////////////////////////////////////
/**
 * @function getGamesList
 * @description returns a list of objects with a "name" attribute equal to the games key value, and a value equal to its name
 * @returns {[{name: string, value: string}]}
 */
function getGamesList(){
    let returnable = []
    for(const [key, value] of Object.entries(Games)){
        returnable.push({
            name: value.name,
            value: key
        })
    }
    return returnable
}
//////////////////////////////////////////////////////////////////////////////////
/**
 * @function getActivityMaximum
 * @description get the maximum number of players an activity will allow
 * @param {String} actCode The activity types code, equivalent to the directories internal key for the activity types object
 * @param {String} gameCode The game code, equivalent to the directories internal key for the games object
 * @return int
 *
 */
function getActivityMaximum(actCode, gameCode){
        return Games[gameCode].act_types[actCode] ? Games[gameCode].act_types[actCode].maxNum : null
}
//////////////////////////////////////////////////////////////////////////////////
/**
 * @function getGamesActivityList
 * @description get a games list of activities as a list of key value objects, where the value is the activities name, and the name is the activity types code it belongs to
 * @param gameCode
 */
function getGamesActivityList(gameCode){
    let returnable = []

    for(const [key, value] of Object.entries(Games[gameCode].act_types)){
        let count = 0
        for(const activity of value.actNames){
            returnable.push({
                label: activity,
                value: `${key}/${count}`,
            })
            count++;
        }
    }
    return returnable
}
//////////////////////////////////////////////////////////////////////////////////
/**
 * @function getGameName
 * @description get a game name from a game code
 */
function getGameName(gameCode){
    return Games[gameCode] ? Games[gameCode].name : null
}
//////////////////////////////////////////////////////////////////////////////////
/**
 * @function getActivityName
 * @description get an activity name from a game code and activity code, and the index of the activity in the act names list
 * @param gameCode
 * @param index
 */
function getActivityName(gameCode,actCode, index){
    return Games[gameCode].act_types[actCode].actNames[index]
}
//////////////////////////////////////////////////////////////////////////////////
export default{
    getGamesList,
    getActivityMaximum,
    getGamesActivityList,
    getGameName,
    getActivityName
}