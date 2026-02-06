import { createServer } from "node:http";
import { serve } from "./server/http.js";

const server = createServer(serve);
server.listen(3000, () => console.log("Tutifruti: http://localhost:3000"));
