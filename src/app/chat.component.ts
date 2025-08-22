import { Component, OnInit, OnDestroy } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ChatService, ContactDto, ChatMessage } from './chat.service';
import { Subscription } from 'rxjs';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  templateUrl: './chat.component.html',
  styleUrls: ['./chat.component.scss'],
})
export class ChatComponent implements OnInit, OnDestroy {
  form: FormGroup;
  private sub!: Subscription;
  newMessage = '';

  contacts: { userId: string; roomId?: string; name: string; avatar: string; lastMessage: string; messages: ChatMessage[] }[] = [];
  rooms: any[] = [];
  selectedChat: any = null;

  // group creation UI
  groupName = '';
  selectedMemberIds: string[] = [];
  allUsers: ContactDto[] = [];

  constructor(private fb: FormBuilder, private chat: ChatService) {
    this.form = this.fb.group({ message: ['', Validators.required] });
  }

  async ngOnInit() {
    await this.chat.connect();

    this.sub = this.chat.onMessage().subscribe(({ roomId, message }) => {
      const room = this.rooms.find(r => String(r.Id) === String(roomId));
      if (room) {
        room.Messages = room.Messages || [];
        room.Messages.push(message);
        room.LastMessage = message.text;
        if (this.selectedChat && this.selectedChat.roomId === room.Id) this.selectedChat.messages = room.Messages;
      } else {
        this.rooms.push({ Id: roomId, Name: 'Unknown', IsGroup: true, Messages: [message], LastMessage: message.text });
      }
    });

    this.loadContactsAndRooms();
  }

  loadContactsAndRooms() {
    this.chat.getContacts().subscribe({
      next: (contacts: ContactDto[]) => {
        this.allUsers = contacts;
        this.contacts = contacts.map(c => ({
          userId: c.id,
          name: c.displayName || c.userName,
          avatar: c.avatar ?? `https://i.pravatar.cc/40?u=${c.id}`,
          lastMessage: '',
          messages: []
        }));
      },
      error: err => console.error('contacts err', err)
    });

    this.chat.getMyRooms().subscribe({
      next: (rooms: any[]) => {
        this.rooms = rooms.map(r => ({
          Id: r.Id,
          Name: r.Name,
          IsGroup: r.IsGroup,
          Participants: r.Participants || [],
          Messages: [],
          LastMessage: r.LastMessage?.Text ?? ''
        }));

        // attach private roomIds to contacts
        const me = this.getCurrentUserId();
        this.rooms.forEach(r => {
          if (!r.IsGroup && Array.isArray(r.Participants)) {
            const other = r.Participants.find((p:any) => String(p.UserId) !== me);
            if (other) {
              const c = this.contacts.find(x => x.userId === String(other.UserId));
              if (c) c.roomId = String(r.Id);
            }
          }
        });

        // Also push group rooms into contacts list so they show in left panel
        this.rooms.filter(r => r.IsGroup).forEach(g => {
          const exists = this.contacts.find(c => c.roomId === String(g.Id));
          if (!exists) {
            this.contacts.unshift({
              userId: '', // no userId for group
              roomId: String(g.Id),
              name: g.Name,
              avatar: `https://i.pravatar.cc/40?u=${g.Id}`,
              lastMessage: g.LastMessage,
              messages: []
            });
          }
        });
      },
      error: err => console.error('myrooms err', err)
    });
  }

  private getCurrentUserId(): string | null {
    const token = localStorage.getItem('CHAT_APP_TOKEN');
    if (!token) return null;
    try { const payload = JSON.parse(atob(token.split('.')[1])); return payload.sub ?? payload.sub; } catch { return null; }
  }

  selectChatByContact(contact: any) {
    if (contact.roomId) {
      this.openRoom(contact.roomId);
      return;
    }
    // create or get private room
    this.chat.getOrCreateOneToOneRoom(contact.userId).subscribe({
      next: async (res) => {
        contact.roomId = res.roomId;
        let room = this.rooms.find(r => String(r.Id) === String(contact.roomId));
        if (!room) {
          room = { Id: contact.roomId, Name: contact.name, IsGroup: false, Messages: [], Participants: [] };
          this.rooms.push(room);
        }
        this.openRoom(contact.roomId);
      },
      error: err => console.error(err)
    });
  }

  openRoom(roomId: string) {
    const r = this.rooms.find(x => String(x.Id) === String(roomId));
    if (!r) return;
    this.selectedChat = { roomId: r.Id, name: r.Name || 'Chat', messages: r.Messages || [] };
    this.chat.joinRoom(String(r.Id)).catch(e => console.error('join failed', e));
    this.chat.getMessages(String(r.Id)).subscribe({
      next: (msgs) => {
        r.Messages = msgs;
        this.selectedChat.messages = msgs;
        if (msgs.length) r.LastMessage = msgs[msgs.length - 1].text;
      },
      error: err => { console.error('load messages err', err); r.Messages = []; this.selectedChat.messages = []; }
    });
  }

  async send() {
    if (!this.newMessage.trim() || !this.selectedChat?.roomId) return;
    const text = this.newMessage.trim();
    const localMsg: ChatMessage = { id: undefined, senderId: 'me', text, timestamp: new Date().toISOString() };
    this.selectedChat.messages.push(localMsg);

    try {
      await this.chat.sendMessage(this.selectedChat.roomId, text);
    } catch (err) {
      console.error('send failed', err);
    } finally {
      this.newMessage = '';
      this.form.reset();
    }
  }

  toggleMemberSelection(userId: string) {
    if (!this.selectedMemberIds.includes(userId)) this.selectedMemberIds.push(userId);
    else this.selectedMemberIds = this.selectedMemberIds.filter(x => x !== userId);
  }

  createGroup() {
    if (!this.groupName.trim() || this.selectedMemberIds.length === 0) { alert('Name and members required'); return; }
    const payload = { name: this.groupName.trim(), memberIds: this.selectedMemberIds };
    this.chat.createGroup(payload).subscribe({
      next: (res:any) => {
        const roomId = res.roomId;
        this.rooms.push({ Id: roomId, Name: this.groupName, IsGroup: true, Participants: this.selectedMemberIds, Messages: [], LastMessage: '' });
        // add to contacts UI
        this.contacts.unshift({ userId: '', roomId: String(roomId), name: this.groupName, avatar: `https://i.pravatar.cc/40?u=${roomId}`, lastMessage: '', messages: [] });
        this.openRoom(roomId);
        this.groupName = '';
        this.selectedMemberIds = [];
      },
      error: err => { console.error(err); alert('Create group failed'); }
    });
  }

  ngOnDestroy() {
    this.sub?.unsubscribe();
    this.chat.disconnect();
  }
}
