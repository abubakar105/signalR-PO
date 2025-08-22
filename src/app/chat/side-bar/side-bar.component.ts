import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ChatService } from '../../chat.service';
import { Subscription } from 'rxjs';
import { CreateGroupModalComponent } from '../create-group-modal/create-group-modal.component';

interface Chat {
  id: number;
  name: string;
  lastMessage: string;
  time: string;
  avatar: string;
  unreadCount?: number;
  isGroup?: boolean;
  online?: boolean;
}

interface Message {
  id: number;
  text: string;
  time: string;
  sent: boolean;
}

@Component({
  selector: 'app-side-bar',
  standalone: true,
  imports: [CommonModule, FormsModule, CreateGroupModalComponent],
  templateUrl: './side-bar.component.html',
  styleUrl: './side-bar.component.css',
})
export class SideBarComponent implements OnInit, OnDestroy { // ADDED: OnDestroy for proper cleanup
  searchText = '';
  selectedChatId = 2;
  newMessage = '';
  usersList: any[] = [];
  messages: any[] = [];
  chatRooms: any[] = [];
  
  // ADDED: rooms array to store all chat rooms with their messages
  // This is needed to maintain message state for all rooms, not just the selected one
  rooms: any[] = [];
  
  selectedChat: any = null;
  private sub: Subscription[] = [];
  isLoadingMessages = false;
  showCreateGroupModal = false;
  isCreatingGroup = false;
  activeTab = 'All';
  tabs = ['All', 'Unread', 'Favorites', 'Groups'];
  
  constructor(private chat: ChatService) {}
  
  async ngOnInit() {
    await this.chat.connect();
    this.loadContactsAndRooms();
    
    // ADDED: Subscribe to real-time messages immediately after connecting
    // This ensures we receive messages as soon as they're sent
    this.subscribeToMessages();
  }
  ngOnDestroy() {
    this.sub.forEach(subscription => subscription.unsubscribe());
  }

  // ADDED: Method to subscribe to real-time messages from SignalR
  // This is the core of real-time messaging - it listens for incoming messages
  private subscribeToMessages() {
    const messagesSub = this.chat.onMessage().subscribe(({ roomId, message }) => {
      // Find the room that this message belongs to
      const room = this.rooms.find(r => String(r.Id) === String(roomId));
      
      if (room) {
        // Initialize Messages array if it doesn't exist
        room.Messages = room.Messages || [];
        
        // ADDED: Duplicate prevention - avoid adding the same message twice
        // This can happen if the server sends the message multiple times
        const messageExists = room.Messages.some((m: any) => 
          m.id === message.id || 
          (m.text === message.text && m.timestamp === message.timestamp)
        );
        
        if (!messageExists) {
          room.Messages.push(message);
          room.LastMessage = message.text;
          
          // ADDED: Update the current view if this message is for the selected chat
          // This ensures the UI updates immediately when a message is received
          if (this.selectedChat && String(this.selectedChat.roomId) === String(room.Id)) {
            this.selectedChat.messages = room.Messages;
            this.messages = room.Messages; // Update the messages array used in template
          }
        }
      } else {
        // ADDED: Create new room if it doesn't exist
        // This handles cases where a message arrives for a room we haven't loaded yet
        const newRoom = { 
          Id: roomId, 
          Name: 'Unknown', 
          IsGroup: true, 
          Messages: [message], 
          LastMessage: message.text 
        };
        this.rooms.push(newRoom);
        
        // Update current view if this is the selected chat
        if (this.selectedChat && String(this.selectedChat.roomId) === String(roomId)) {
          this.selectedChat.messages = newRoom.Messages;
          this.messages = newRoom.Messages;
        }
      }
    });

    this.sub.push(messagesSub);
  }

  loadContactsAndRooms() {
    const contactsSub = this.chat.getContacts().subscribe({
      next: (contacts) => {
        debugger;
        this.usersList = contacts;
      },
      error: (err) => {
        console.error('Error loading contacts:', err);
      },
    });

    const roomsSub = this.chat.getMyRooms().subscribe({
      next: (rooms) => {
        this.chatRooms = rooms;
      },
      error: (err) => {
        console.error('Error loading chat rooms:', err);
      },
    });
    this.sub.push(contactsSub, roomsSub);
  }

  async selectChat(chat: any) {
    debugger;
    this.selectedChatId = chat.id;
    if (this.selectedChat && this.selectedChat.roomId) {
      await this.chat.leaveRoom(this.selectedChat.roomId);
    }

    if (chat.isGroup) {
      this.selectedChat = { roomId: chat.id, messages: [] };
      await this.loadMessages(chat.id);
      await this.chat.joinRoom(chat.id);
    } else {
      this.chat.getOrCreateOneToOneRoom(chat.id).subscribe({
        next: async (res) => {
          this.selectedChat = { roomId: res.roomId, messages: [] };
          await this.loadMessages(res.roomId);
          await this.chat.joinRoom(res.roomId);
        },
        error: (err) => {
          console.error('Error getting or creating chat room:', err);
        },
      });
    }
  }

  async loadMessages(roomId: string) {
    try {
      const messages = await this.chat.getMessages(roomId).toPromise();
      if (messages) {
        const formattedMessages = messages.map(msg => ({
          id: msg.id,
          text: msg.text,
          time: msg.timestamp,
          timestamp: msg.timestamp,
          sent: msg.senderId === this.getCurrentUserId(),
          senderId: msg.senderId
        })).sort((a, b) => 
          new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
        );
        let room = this.rooms.find(r => String(r.Id) === String(roomId));
        if (!room) {
          room = { 
            Id: roomId, 
            Name: 'Chat', 
            IsGroup: false, 
            Messages: formattedMessages,
            LastMessage: formattedMessages[formattedMessages.length - 1]?.text || ''
          };
          this.rooms.push(room);
        } else {
          room.Messages = formattedMessages;
        }
        if (this.selectedChat) {
          this.selectedChat.messages = formattedMessages;
          this.messages = formattedMessages;
        }
      }
    } catch (error) {
      console.error('Error loading messages:', error);
      this.messages = [];
      if (this.selectedChat) {
        this.selectedChat.messages = [];
      }
    }
  }

  async send() {
    if (this.newMessage.trim() && this.selectedChat && this.selectedChat.roomId) {
      debugger;
      const messageText = this.newMessage.trim();
      this.newMessage = '';
      try {
        await this.chat.sendMessage(this.selectedChat.roomId, messageText); 
      } catch (error) {
        console.error('Error sending message:', error);
        this.newMessage = messageText;
      }
    }
  }

  setActiveTab(tab: string) {
    this.activeTab = tab;
  }

  getSelectedChat(): Chat | undefined {
    return this.usersList.find((chat) => chat.id === this.selectedChatId);
  }

  openCreateGroupModal() {
    this.showCreateGroupModal = true;
  }

  closeCreateGroupModal() {
    this.showCreateGroupModal = false;
  }

  async onCreateGroup(groupData: any) {
    this.isCreatingGroup = true;
    try {
      const response = await this.chat.createGroup(groupData).toPromise();
      if (response) {
        this.loadContactsAndRooms();
        this.closeCreateGroupModal();
        console.log('Group created successfully:', response.roomId);
      }
    } catch (error) {
      console.error('Error creating group:', error);
    } finally {
      this.isCreatingGroup = false;
    }
  }

  getAvailableUsersForGroup(): any[] {
    return this.usersList.filter((contact) => !contact.isGroup);
  }

  // ADDED: Helper method to get current user ID
  // This is needed to determine which messages were sent by the current user
  // You need to implement this based on your authentication system
  private getCurrentUserId(): string {
    // TODO: Implement this method based on your authentication system
    // For example, you might get this from:
    // - localStorage: return localStorage.getItem('CURRENT_USER_ID') || '';
    // - JWT token: return this.authService.getCurrentUserId();
    // - User service: return this.userService.getCurrentUser()?.id || '';
    return localStorage.getItem('CURRENT_USER_ID') || '';
  }
}