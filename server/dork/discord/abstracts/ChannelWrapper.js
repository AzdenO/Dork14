/**
 * @class ChannelWrapper
 * @description Wrapper class for a discord channel object
 */
/////////////////////////////////////////////////////////////////////////////////
export default class ChannelWrapper {

    /////////////////////////////////////////////////////////////////////////////
    /**
     * @constructor
     * @param {Channel} channel Discord channel object
     * @param {Abstracts} abstracts Discord abstract modules
     */
    constructor(channel, abstracts){
        this.channel = channel;
        this.abstracts = abstracts;
    }
    /////////////////////////////////////////////////////////////////////////////
    /**
     * @function getChannelName
     * @returns {String}
     */
    getChannelName(){
        return this.channel.name;
    }
    /////////////////////////////////////////////////////////////////////////////
    /**
     * @function getChannelId
     * @returns {String}
     */
    getChannelId(){
        return this.channel.id
    }
}