// io() builds a socket.io connection. "Socket" is only its type.
import { io, type Socket } from "socket.io-client";
// borrows the shared api client, only to read its server address. so the address is written in one place.
import { api } from "@/lib/api";

/**
 * builds a chat socket. it does not connect by itself, so the caller can add its listeners first.
 * safety: no token is read or passed here. "withCredentials" tells the browser to send the
 * httponly login cookie by itself, and page code never sees it.
 */
export function createChatSocket(): Socket {
  const address = api.defaults.baseURL as string;

  // on the live site the address is only a path ("/api/v1"), and next.js passes the calls on to the api.
  if (address.startsWith("/")) {
    return io("/chat", {
      withCredentials: true,
      autoConnect: false,
      // the passing on works with normal requests ("polling"), so no websocket is tried.
      transports: ["polling"],
      upgrade: false,
      // next.js removes a slash at the end of a path, so none is sent.
      addTrailingSlash: false,
    });
  }

  // ".origin" keeps only "http://localhost:3000" and drops "/api/v1", because the chat is not a rest route.
  const origin = new URL(address).origin;

  return io(`${origin}/chat`, {
    withCredentials: true,
    autoConnect: false,
  });
}
