/**
 * @class ConnectionError
 * @description general error to describe a failure to connect to mongo atlas
 */
export class ConnectionError extends Error{
    constructor(message) {
        super();
        this.message = message;
        this.code = "CNC_ERR"
    }
}