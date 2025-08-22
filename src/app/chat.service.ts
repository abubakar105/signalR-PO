import { Injectable } from '@angular/core';
import { HubConnection, HubConnectionBuilder, HubConnectionState, LogLevel } from '@microsoft/signalr';
import { environment } from '../environments/environment';
import { Observable } from 'rxjs';
import { HttpClient } from '@angular/common/http';

export interface ChatMessage { id?: string; senderId?: string; text: string; timestamp: string; }
export interface ContactDto { id: string; userName: string; displayName: string; avatar?: string; }

@Injectable({ providedIn: 'root' })
export class ChatService {
  private hub!: HubConnection;
  private hubUrl = environment.hubUrl;
  private apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  async connect(): Promise<void> {
    const token = localStorage.getItem('CHAT_APP_TOKEN') ?? '';
    if (this.hub && this.hub.state === HubConnectionState.Connected) return;

    this.hub = new HubConnectionBuilder()
      .withUrl(this.hubUrl, { accessTokenFactory: () => token })
      .withAutomaticReconnect()
      .configureLogging(LogLevel.Warning)
      .build();

    await this.hub.start();
  }

  async disconnect(): Promise<void> {
    if (this.hub && this.hub.state === HubConnectionState.Connected) {
      try { await this.hub.stop(); } catch (e) { console.warn(e); }
    }
  }

  async joinRoom(roomId: string): Promise<void> {
    if (!this.hub || this.hub.state !== HubConnectionState.Connected) await this.connect();
    await this.hub.invoke('JoinRoom', roomId);
  }

  async leaveRoom(roomId: string): Promise<void> {
    if (!this.hub || this.hub.state !== HubConnectionState.Connected) return;
    await this.hub.invoke('LeaveRoom', roomId);
  }

  async sendMessage(roomId: string, text: string): Promise<void> {
    if (!this.hub || this.hub.state !== HubConnectionState.Connected) await this.connect();
    await this.hub.invoke('SendMessage', roomId, text);
  }

  // Create group via API
  createGroup(data:any) {
    const payload = { name: data.name, memberIds: data.memberIds.map((id: any) => id) };
    return this.http.post<{ roomId: string }>(`${this.apiUrl}/Contacts/createGroup`, payload);
  }

  getOrCreateOneToOneRoom(friendId: string) {
    return this.http.post<{ roomId: string }>(`${this.apiUrl}/Contacts/oneToOne/${friendId}`, {});
  }

  getMessages(roomId: string, skip = 0, take = 50) {
    return this.http.get<ChatMessage[]>(`${this.apiUrl}/Contacts/${roomId}/messages?skip=${skip}&take=${take}`);
  }
addMembersToGroup(roomId: string, userIds: string[]): Observable<any> {
  return this.http.post(`${this.apiUrl}/contacts/${roomId}/members`, userIds);
}

/**
 * Get group members
 */
getGroupMembers(roomId: string): Observable<any[]> {
  // This endpoint might need to be implemented in your backend if not already available
  return this.http.get<any[]>(`${this.apiUrl}/contacts/${roomId}/members`);
}
  getContacts() {
    return this.http.get<ContactDto[]>(`${this.apiUrl}/Contacts`);
  }

  getMyRooms() {
    return this.http.get<any[]>(`${this.apiUrl}/Contacts/my-rooms`);
  }

  // Reusable subscription: onMessage and GroupCreated
  onMessage(): Observable<{ roomId: string, message: ChatMessage }> {
    return new Observable(obs => {
      if (!this.hub) { obs.error('Hub not initialized'); return; }

      const handler = (roomId: string, message: any) => {
        const chatMsg: ChatMessage = {
          id: message?.Id ?? message?.id,
          senderId: message?.SenderId ?? message?.senderId,
          text: message?.Text ?? message?.text,
          timestamp: message?.Timestamp ?? message?.timestamp
        };
        obs.next({ roomId: String(roomId), message: chatMsg });
      };

      // const groupHandler = (payload: any) => {
      //   // payload contains room info; create a system message
      //   const sysMsg: ChatMessage = { id: undefined, senderId: undefined, text: `Group "${payload.name}" created`, timestamp: new Date().toISOString() };
      //   obs.next({ roomId: String(payload.roomId), message: sysMsg });
      // };

      this.hub.on('ReceiveMessage', handler);
      // this.hub.on('GroupCreated', groupHandler);

      return () => {
        try { this.hub.off('ReceiveMessage', handler); } catch {}
        // try { this.hub.off('GroupCreated', groupHandler); } catch {}
      };
    });
  }
}
