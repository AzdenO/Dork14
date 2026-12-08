export default class GeneralOperationFailureError extends Error {
    constructor(message) {
        super();
        this.message = message;
        this.code = "GEN_ERR"
    }
}