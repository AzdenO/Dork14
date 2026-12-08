/**
 * @module FormEvaluator
 * @description Module used by the controller to process incoming forms specifically for it
 */

import customParseFormat from 'dayjs/plugin/customParseFormat.js'
import utc from 'dayjs/plugin/utc.js'
import timezone from 'dayjs/plugin/timezone.js'
import dayjs from "dayjs";
import GameDirectory from "../../../../../services/service/games/GameDirectory.js";

dayjs.extend(customParseFormat);
dayjs.extend(utc);
dayjs.extend(timezone);

let Abstracts = null;

let timezones = {
    GMT: "Europe/London",
    BST: "Europe/London",
    EST: "America/New_York",
    EDT: "America/New_York",
    CST: "America/Chicago",
    CDT: "America/Chicago",
    PST: "America/Los_Angeles"
}

///////////////////////////////////////////////////////////////////////////////////////////////
function init(abstracts){
    Abstracts = abstracts;
}
///////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function routeParser
 * @description parse the customid of the form to determine the forms purpose
 * @param {Interaction} interaction The interaction the form is tied to
 */
function routeParser(interaction){
    let routeWhole = Abstracts.InteractionProcessor.getInteractionId(interaction);
    let route = routeWhole.split("/")
    let routeBlock = {
        destination: route[0],
        intent: route[1],
        params: route.splice(2)
    }
    return routeBlock;
}
///////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function getDropdownSelection
 * @description get a dropdown selection from the form
 * @param interaction Interaction object tied to the form
 * @param {String} listId Id of the dropdown on the form
 */
function getDropdownSelection(interaction, listId){
    return Abstracts.InteractionProcessor.getStringSelection(interaction, listId);
}
///////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function getTime
 * @description get the time that was input to a form by the user, verify it is in the correct format, and convert it to unix seconds
 * @param {Interaction} interaction The interaction the form is tied to
 * @param {String} timeId Id of the field on the form for time
 */
function getTime(interaction, timeId){

    let returnable = {
        pass: false,
        value: ""
    }

    let input = Abstracts.InteractionProcessor.getTextInput(interaction, timeId);
    const split = input.split(" ");
    try{
        const date = dayjs.tz(split[0]+" "+split[1],"DD/MM HH:mm",timezones[split[2].toUpperCase()]);
        const unixSeconds = Math.floor(date.valueOf() / 1000);
        if(unixSeconds*1000 < Date.now()){
            returnable.pass = false
            returnable.value = ("Activity cannot be set in the past")
            return returnable
        }
        returnable.pass = true;
        returnable.value = unixSeconds
        returnable.input = input
        return returnable;
    }catch(err){
        console.log(err.stack);
        returnable.value = `Was given (${input}) and expected format (DD/MM HH:mm TMZ)`
        return returnable;
    }
}
///////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function getActivitySelection
 * @description get the activity code and name of the activity the player selected
 * @param interaction
 * @param listId
 */
function getActivitySelection(interaction, listId){
    let selected = getDropdownSelection(interaction, listId);
}
export default {
    init,
    routeParser,
    getDropdownSelection,
    getTime
}