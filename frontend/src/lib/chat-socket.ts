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
  // ".origin" keeps only "http://localhost:3000" and drops "/api/v1", because the chat is not a rest route.
  const origin = new URL(api.defaults.baseURL as string).origin;

  return io(`${origin}/chat`, {
    withCredentials: true,
    autoConnect: false,
  });
}
