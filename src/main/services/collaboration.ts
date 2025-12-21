/**
 * 协作服务
 * 团队共享剪贴板、实时协作、分享链接
 */

import * as crypto from 'crypto';

export interface Team {
  id: string;
  name: string;
  ownerId: string;
  members: TeamMember[];
  createdAt: number;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: 'owner' | 'admin' | 'member' | 'viewer';
  joinedAt: number;
}

export interface SharedItem {
  id: string;
  content: string;
  type: string;
  sharedBy: string;
  sharedAt: number;
  teamId?: string;
  permissions: SharePermission[];
  expiresAt?: number;
  accessCount: number;
  maxAccess?: number;
}

export interface SharePermission {
  type: 'team' | 'user' | 'link';
  targetId?: string;
  canView: boolean;
  canCopy: boolean;
  canEdit: boolean;
}

export interface ShareLink {
  id: string;
  itemId: string;
  token: string;
  createdAt: number;
  expiresAt?: number;
  accessCount: number;
  maxAccess?: number;
  password?: string;
}

export interface CollaborativeTemplate {
  id: string;
  name: string;
  content: string;
  variables: string[];
  teamId: string;
  createdBy: string;
  createdAt: number;
  updatedAt: number;
  version: number;
  editors: string[];
}

export class CollaborationService {
  private teams: Map<string, Team> = new Map();
  private sharedItems: Map<string, SharedItem> = new Map();
  private shareLinks: Map<string, ShareLink> = new Map();
  private templates: Map<string, CollaborativeTemplate> = new Map();
  private currentUserId: string = '';

  setCurrentUser(userId: string): void {
    this.currentUserId = userId;
  }

  // Team management
  createTeam(name: string): Team {
    const team: Team = {
      id: crypto.randomBytes(8).toString('hex'),
      name,
      ownerId: this.currentUserId,
      members: [
        {
          id: this.currentUserId,
          name: 'You',
          email: '',
          role: 'owner',
          joinedAt: Date.now(),
        },
      ],
      createdAt: Date.now(),
    };

    this.teams.set(team.id, team);
    return team;
  }

  getTeam(id: string): Team | undefined {
    return this.teams.get(id);
  }

  getUserTeams(): Team[] {
    return Array.from(this.teams.values()).filter(team =>
      team.members.some(m => m.id === this.currentUserId)
    );
  }

  inviteMember(teamId: string, member: Omit<TeamMember, 'joinedAt'>): boolean {
    const team = this.teams.get(teamId);
    if (!team) return false;

    // Check permission
    const currentMember = team.members.find(m => m.id === this.currentUserId);
    if (!currentMember || !['owner', 'admin'].includes(currentMember.role)) {
      return false;
    }

    team.members.push({
      ...member,
      joinedAt: Date.now(),
    });

    return true;
  }

  removeMember(teamId: string, memberId: string): boolean {
    const team = this.teams.get(teamId);
    if (!team) return false;

    const currentMember = team.members.find(m => m.id === this.currentUserId);
    if (!currentMember || !['owner', 'admin'].includes(currentMember.role)) {
      return false;
    }

    // Cannot remove owner
    if (memberId === team.ownerId) return false;

    team.members = team.members.filter(m => m.id !== memberId);
    return true;
  }

  // Sharing
  shareToTeam(content: string, type: string, teamId: string): SharedItem {
    const item: SharedItem = {
      id: crypto.randomBytes(8).toString('hex'),
      content,
      type,
      sharedBy: this.currentUserId,
      sharedAt: Date.now(),
      teamId,
      permissions: [
        {
          type: 'team',
          targetId: teamId,
          canView: true,
          canCopy: true,
          canEdit: false,
        },
      ],
      accessCount: 0,
    };

    this.sharedItems.set(item.id, item);
    return item;
  }

  getTeamSharedItems(teamId: string): SharedItem[] {
    return Array.from(this.sharedItems.values()).filter(item => item.teamId === teamId);
  }

  // Share links
  createShareLink(
    content: string,
    type: string,
    options?: {
      expiresIn?: number;
      maxAccess?: number;
      password?: string;
    }
  ): ShareLink {
    const itemId = crypto.randomBytes(8).toString('hex');
    const token = crypto.randomBytes(16).toString('hex');

    // Store the shared item
    const item: SharedItem = {
      id: itemId,
      content,
      type,
      sharedBy: this.currentUserId,
      sharedAt: Date.now(),
      permissions: [
        {
          type: 'link',
          canView: true,
          canCopy: true,
          canEdit: false,
        },
      ],
      accessCount: 0,
      maxAccess: options?.maxAccess,
      expiresAt: options?.expiresIn ? Date.now() + options.expiresIn : undefined,
    };

    this.sharedItems.set(itemId, item);

    // Create share link
    const link: ShareLink = {
      id: crypto.randomBytes(8).toString('hex'),
      itemId,
      token,
      createdAt: Date.now(),
      expiresAt: options?.expiresIn ? Date.now() + options.expiresIn : undefined,
      accessCount: 0,
      maxAccess: options?.maxAccess,
      password: options?.password ? this.hashPassword(options.password) : undefined,
    };

    this.shareLinks.set(link.id, link);

    return link;
  }

  accessShareLink(token: string, password?: string): SharedItem | null {
    const link = Array.from(this.shareLinks.values()).find(l => l.token === token);
    if (!link) return null;

    // Check expiration
    if (link.expiresAt && Date.now() > link.expiresAt) {
      return null;
    }

    // Check max access
    if (link.maxAccess && link.accessCount >= link.maxAccess) {
      return null;
    }

    // Check password
    if (link.password && (!password || this.hashPassword(password) !== link.password)) {
      return null;
    }

    const item = this.sharedItems.get(link.itemId);
    if (!item) return null;

    // Update access count
    link.accessCount++;
    item.accessCount++;

    return item;
  }

  revokeShareLink(linkId: string): boolean {
    return this.shareLinks.delete(linkId);
  }

  getShareLinks(): ShareLink[] {
    return Array.from(this.shareLinks.values()).filter(link => {
      const item = this.sharedItems.get(link.itemId);
      return item?.sharedBy === this.currentUserId;
    });
  }

  generateShareUrl(link: ShareLink): string {
    // In real implementation, this would be your server URL
    return `https://aipaste.app/share/${link.token}`;
  }

  // Collaborative templates
  createCollaborativeTemplate(
    name: string,
    content: string,
    teamId: string
  ): CollaborativeTemplate {
    const variables = this.extractVariables(content);

    const template: CollaborativeTemplate = {
      id: crypto.randomBytes(8).toString('hex'),
      name,
      content,
      variables,
      teamId,
      createdBy: this.currentUserId,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      version: 1,
      editors: [this.currentUserId],
    };

    this.templates.set(template.id, template);
    return template;
  }

  updateCollaborativeTemplate(
    id: string,
    updates: { name?: string; content?: string }
  ): CollaborativeTemplate | null {
    const template = this.templates.get(id);
    if (!template) return null;

    // Check permission
    const team = this.teams.get(template.teamId);
    if (!team) return null;

    const member = team.members.find(m => m.id === this.currentUserId);
    if (!member || member.role === 'viewer') return null;

    if (updates.name) template.name = updates.name;
    if (updates.content) {
      template.content = updates.content;
      template.variables = this.extractVariables(updates.content);
    }

    template.updatedAt = Date.now();
    template.version++;

    if (!template.editors.includes(this.currentUserId)) {
      template.editors.push(this.currentUserId);
    }

    return template;
  }

  getTeamTemplates(teamId: string): CollaborativeTemplate[] {
    return Array.from(this.templates.values()).filter(t => t.teamId === teamId);
  }

  private extractVariables(content: string): string[] {
    const matches = content.match(/\{\{(\w+)\}\}/g) || [];
    return [...new Set(matches.map(m => m.replace(/[{}]/g, '')))];
  }

  private hashPassword(password: string): string {
    return crypto.createHash('sha256').update(password).digest('hex');
  }

  // Real-time collaboration (simplified - in production use WebSocket)
  broadcastUpdate(teamId: string, type: string, data: any): void {
    // In production, this would send to a WebSocket server
    console.log('Broadcast to team:', teamId, type, data);
  }

  // Permission check helpers
  canViewItem(itemId: string): boolean {
    const item = this.sharedItems.get(itemId);
    if (!item) return false;
    if (item.sharedBy === this.currentUserId) return true;

    for (const perm of item.permissions) {
      if (perm.type === 'team' && perm.targetId && perm.canView) {
        const team = this.teams.get(perm.targetId);
        if (team?.members.some(m => m.id === this.currentUserId)) return true;
      }
      if (perm.type === 'user' && perm.targetId === this.currentUserId && perm.canView) {
        return true;
      }
    }

    return false;
  }

  canEditItem(itemId: string): boolean {
    const item = this.sharedItems.get(itemId);
    if (!item) return false;
    if (item.sharedBy === this.currentUserId) return true;

    for (const perm of item.permissions) {
      if (perm.type === 'team' && perm.targetId && perm.canEdit) {
        const team = this.teams.get(perm.targetId);
        const member = team?.members.find(m => m.id === this.currentUserId);
        if (member && ['owner', 'admin', 'member'].includes(member.role)) return true;
      }
      if (perm.type === 'user' && perm.targetId === this.currentUserId && perm.canEdit) {
        return true;
      }
    }

    return false;
  }
}

export const collaboration = new CollaborationService();
