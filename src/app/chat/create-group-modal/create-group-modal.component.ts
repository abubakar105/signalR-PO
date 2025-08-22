// create-group-modal.component.ts
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

export interface CreateGroupData {
  name: string;
  memberIds: string[];
}

export interface User {
  id: string;
  name: string;
  userName?: string;
  isGroup: boolean;
}

@Component({
  selector: 'app-create-group-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="modal-overlay" *ngIf="isVisible" (click)="onOverlayClick($event)">
      <div class="modal-content" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <h2>Create New Group</h2>
          <button class="close-btn" (click)="onClose()">×</button>
        </div>
        
        <div class="modal-body">
          <!-- Group Name Input -->
          <div class="group-name-section">
            <div class="group-avatar-placeholder">
              <span class="group-icon">👥</span>
            </div>
            <input 
              type="text" 
              class="group-name-input" 
              placeholder="Group subject"
              [(ngModel)]="groupName"
              maxlength="100">
          </div>
          
          <!-- Add Participants Section -->
          <div class="participants-section">
            <div class="section-header">
              <span class="participant-count">Add participants ({{ selectedMembers.length }}/{{ maxMembers }})</span>
            </div>
            
            <!-- Search Users -->
            <div class="search-users">
              <input 
                type="text" 
                placeholder="Search users..."
                [(ngModel)]="searchText"
                class="search-input">
            </div>
            
            <!-- Selected Members -->
            <div class="selected-members" *ngIf="selectedMembers.length > 0">
              <div class="selected-member" *ngFor="let member of selectedMembers">
                <span class="member-avatar">👤</span>
                <span class="member-name">{{ member.name }}</span>
                <button class="remove-member" (click)="removeMember(member.id)">×</button>
              </div>
            </div>
            
            <!-- Available Users List -->
            <div class="users-list">
              <div 
                class="user-item" 
                *ngFor="let user of getFilteredUsers()"
                [class.selected]="isUserSelected(user.id)"
                (click)="toggleUser(user)">
                
                <div class="user-info">
                  <div class="user-avatar">👤</div>
                  <div class="user-details">
                    <span class="user-name">{{ user.name }}</span>
                    <span class="user-username" *ngIf="user.userName">{{ user.userName }}</span>
                  </div>
                </div>
                
                <div class="user-checkbox">
                  <input 
                    type="checkbox" 
                    [checked]="isUserSelected(user.id)"
                    (click)="$event.stopPropagation()">
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <div class="modal-footer">
          <button class="btn btn-secondary" (click)="onClose()">Cancel</button>
          <button 
            class="btn btn-primary" 
            [disabled]="!canCreateGroup()"
            (click)="onCreate()">
            Create Group
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .modal-overlay {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.5);
      display: flex;
      justify-content: center;
      align-items: center;
      z-index: 1000;
    }

    .modal-content {
      background: white;
      border-radius: 8px;
      width: 500px;
      max-width: 90vw;
      max-height: 80vh;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 20px;
      border-bottom: 1px solid #e9edef;
      background: #00a884;
      color: white;
    }

    .modal-header h2 {
      margin: 0;
      font-size: 18px;
      font-weight: 500;
    }

    .close-btn {
      background: none;
      border: none;
      font-size: 24px;
      color: white;
      cursor: pointer;
      padding: 0;
      width: 30px;
      height: 30px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 50%;
    }

    .close-btn:hover {
      background: rgba(255, 255, 255, 0.1);
    }

    .modal-body {
      flex: 1;
      overflow-y: auto;
      padding: 20px;
    }

    .group-name-section {
      display: flex;
      align-items: center;
      gap: 16px;
      margin-bottom: 24px;
      padding-bottom: 20px;
      border-bottom: 1px solid #e9edef;
    }

    .group-avatar-placeholder {
      width: 64px;
      height: 64px;
      border-radius: 50%;
      background: #e9edef;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 24px;
    }

    .group-name-input {
      flex: 1;
      border: none;
      outline: none;
      font-size: 16px;
      padding: 8px 0;
      border-bottom: 1px solid #00a884;
      background: transparent;
    }

    .group-name-input::placeholder {
      color: #667781;
    }

    .participants-section {
      flex: 1;
    }

    .section-header {
      margin-bottom: 16px;
    }

    .participant-count {
      color: #00a884;
      font-size: 14px;
      font-weight: 500;
    }

    .search-input {
      width: 100%;
      padding: 12px 16px;
      border: 1px solid #e9edef;
      border-radius: 24px;
      outline: none;
      font-size: 14px;
      margin-bottom: 16px;
    }

    .search-input:focus {
      border-color: #00a884;
    }

    .selected-members {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 16px;
      max-height: 120px;
      overflow-y: auto;
    }

    .selected-member {
      display: flex;
      align-items: center;
      gap: 8px;
      background: #e7f3ff;
      border: 1px solid #00a884;
      border-radius: 16px;
      padding: 6px 12px;
      font-size: 12px;
    }

    .member-avatar {
      font-size: 14px;
    }

    .member-name {
      color: #111b21;
      font-weight: 500;
    }

    .remove-member {
      background: none;
      border: none;
      color: #00a884;
      cursor: pointer;
      font-size: 16px;
      padding: 0;
      margin-left: 4px;
    }

    .users-list {
      max-height: 300px;
      overflow-y: auto;
    }

    .user-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px 8px;
      cursor: pointer;
      border-radius: 8px;
      transition: background-color 0.2s;
    }

    .user-item:hover {
      background: #f5f6f6;
    }

    .user-item.selected {
      background: #e7f3ff;
    }

    .user-info {
      display: flex;
      align-items: center;
      gap: 12px;
      flex: 1;
    }

    .user-avatar {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      background: #ddd;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 18px;
    }

    .user-details {
      display: flex;
      flex-direction: column;
    }

    .user-name {
      font-size: 16px;
      font-weight: 500;
      color: #111b21;
    }

    .user-username {
      font-size: 14px;
      color: #667781;
    }

    .user-checkbox {
      margin-right: 8px;
    }

    .user-checkbox input {
      width: 18px;
      height: 18px;
      accent-color: #00a884;
    }

    .modal-footer {
      display: flex;
      justify-content: flex-end;
      gap: 12px;
      padding: 20px;
      border-top: 1px solid #e9edef;
      background: #f8f9fa;
    }

    .btn {
      padding: 10px 20px;
      border-radius: 24px;
      border: none;
      font-size: 14px;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.2s;
    }

    .btn-secondary {
      background: #e4e6ea;
      color: #111b21;
    }

    .btn-secondary:hover {
      background: #d3d6db;
    }

    .btn-primary {
      background: #00a884;
      color: white;
    }

    .btn-primary:hover:not(:disabled) {
      background: #008f72;
    }

    .btn-primary:disabled {
      background: #bdc1c6;
      cursor: not-allowed;
    }

    /* Scrollbar styling */
    .users-list::-webkit-scrollbar,
    .selected-members::-webkit-scrollbar {
      width: 6px;
    }

    .users-list::-webkit-scrollbar-track,
    .selected-members::-webkit-scrollbar-track {
      background: transparent;
    }

    .users-list::-webkit-scrollbar-thumb,
    .selected-members::-webkit-scrollbar-thumb {
      background: rgba(0, 0, 0, 0.2);
      border-radius: 3px;
    }
  `]
})
export class CreateGroupModalComponent {
  @Input() isVisible = false;
  @Input() availableUsers: User[] = [];
  @Output() close = new EventEmitter<void>();
  @Output() createGroup = new EventEmitter<CreateGroupData>();

  groupName = '';
  searchText = '';
  selectedMembers: User[] = [];
  maxMembers = 256;

  onClose() {
    this.resetForm();
    this.close.emit();
  }

  onOverlayClick(event: Event) {
    if (event.target === event.currentTarget) {
      this.onClose();
    }
  }

  onCreate() {
    if (this.canCreateGroup()) {
      this.createGroup.emit({
        name: this.groupName.trim(),
        memberIds: this.selectedMembers.map(m => m.id)
      });
      this.resetForm();
    }
  }

  toggleUser(user: User) {
    const index = this.selectedMembers.findIndex(m => m.id === user.id);
    if (index > -1) {
      this.selectedMembers.splice(index, 1);
    } else if (this.selectedMembers.length < this.maxMembers) {
      this.selectedMembers.push(user);
    }
  }

  removeMember(userId: string) {
    this.selectedMembers = this.selectedMembers.filter(m => m.id !== userId);
  }

  isUserSelected(userId: string): boolean {
    return this.selectedMembers.some(m => m.id === userId);
  }

  getFilteredUsers(): User[] {
    const searchLower = this.searchText.toLowerCase().trim();
    return this.availableUsers
      .filter(user => !user.isGroup) // Only show individual users, not groups
      .filter(user => {
        if (!searchLower) return true;
        return user.name.toLowerCase().includes(searchLower) ||
               (user.userName && user.userName.toLowerCase().includes(searchLower));
      });
  }

  canCreateGroup(): boolean {
    return this.groupName.trim().length > 0 && this.selectedMembers.length > 0;
  }

  private resetForm() {
    this.groupName = '';
    this.searchText = '';
    this.selectedMembers = [];
  }
}