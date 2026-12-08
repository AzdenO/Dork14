/**
 * @class MessageWrapper
 * @description Wrapper class for discord messages
 */
export default class MessageWrapper{

    ////////////////////////////////////////////////////////////////////
    /**
     * @constructor
     * @param {Message} message discord message object
     */
    constructor(message){
        this.timestamp = message.createdTimestamp;
        this.authorid = message.author.id;
        this.authorName = message.author.displayName;
        this.content = null;
        this.message = message;
        this.channel = message.channel.id
    }
    ///////////////////////////////////////////////////////////////////
    getTimeStamp(){
        return this.timestamp;
    }
    ///////////////////////////////////////////////////////////////////
    getAuthorId(){
        return this.authorid;
    }
    ///////////////////////////////////////////////////////////////////
    getAuthorName(){
        return this.authorName;
    }
    ///////////////////////////////////////////////////////////////////
    getContent(){
        return this.content;
    }
    ///////////////////////////////////////////////////////////////////
    getChannel(){
        return this.channel;
    }
    //////////////////////////////////////////////////////////////////
    async delete(){
        await this.message.delete();
    }
}