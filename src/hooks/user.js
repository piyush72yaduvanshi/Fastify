const validateToken = () =>{
    return new Promise((resolve, reject) => {
        // token validation logic here
        resolve();
        // reject(new Error("Invalid token"));
    });
}

export const authHandler =  (request, reply,done) => {
    console.log("Auth handler called");
    validateToken().then(() => {
        done();
    }).catch(() => {
        reply.code(401);
        done(err);
    });
};