/**
 * @module ButtonGeneration
 * @description abstraction module for generating buttons within action rows
 * @author AzdenO
 */

import {ActionRowBuilder, ButtonBuilder, ButtonStyle} from "discord.js";

/////////////////////////////////////////////////////////////////////////////
/**
 * @function buildButton
 * @description build a discord compatible button from the provided parameters
 * @param {String} label
 * @param {String} route
 * @param {String} colour
 */
function buildButton(label, route, colour){
    return new ButtonBuilder().setCustomId(route).setLabel(label).setStyle(ButtonStyle.Danger)
}
/////////////////////////////////////////////////////////////////////////////
/**
 * @function buildRow
 * @description build a discord compatible action row from a list of components
 * @param {any[]} components A list of discord compatible components
 */
function buildRow(components){
    return new ActionRowBuilder().addComponents(...components)
}
/////////////////////////////////////////////////////////////////////////////
export default{
    buildButton,
    buildRow,
}