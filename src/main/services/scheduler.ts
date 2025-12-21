/**
 * 定时任务调度器
 * 支持定时粘贴、定时清理、定时同步等
 */

export interface ScheduledTask {
  id: string;
  name: string;
  type: TaskType;
  config: Record<string, any>;
  schedule: TaskSchedule;
  enabled: boolean;
  lastRun?: number;
  nextRun?: number;
  createdAt: number;
}

export type TaskType =
  | 'paste'
  | 'cleanup'
  | 'sync'
  | 'backup'
  | 'notify'
  | 'pipeline'
  | 'webhook'
  | 'custom';

export interface TaskSchedule {
  type: 'once' | 'interval' | 'cron' | 'daily' | 'weekly';
  value: string | number;
  timezone?: string;
}

export interface TaskExecution {
  taskId: string;
  startTime: number;
  endTime?: number;
  success: boolean;
  result?: any;
  error?: string;
}

export class SchedulerService {
  private tasks: Map<string, ScheduledTask> = new Map();
  private timers: Map<string, NodeJS.Timeout> = new Map();
  private executionHistory: TaskExecution[] = [];
  private taskHandlers: Map<TaskType, (config: any) => Promise<any>> = new Map();

  constructor() {
    this.registerDefaultHandlers();
  }

  private registerDefaultHandlers() {
    this.taskHandlers.set('cleanup', async (config) => {
      // Cleanup old items
      const maxAge = config.maxAge || 30 * 24 * 60 * 60 * 1000; // 30 days
      return { type: 'cleanup', maxAge };
    });

    this.taskHandlers.set('backup', async (config) => {
      // Create backup
      return { type: 'backup', path: config.path };
    });

    this.taskHandlers.set('notify', async (config) => {
      return { type: 'notify', message: config.message };
    });

    this.taskHandlers.set('webhook', async (config) => {
      try {
        const response = await fetch(config.url, {
          method: config.method || 'POST',
          headers: config.headers || { 'Content-Type': 'application/json' },
          body: JSON.stringify(config.body || {}),
        });
        return { success: response.ok };
      } catch (error) {
        return { success: false, error: String(error) };
      }
    });
  }

  addTask(task: ScheduledTask): void {
    this.tasks.set(task.id, task);
    if (task.enabled) {
      this.scheduleTask(task);
    }
  }

  getTask(id: string): ScheduledTask | undefined {
    return this.tasks.get(id);
  }

  getAllTasks(): ScheduledTask[] {
    return Array.from(this.tasks.values());
  }

  updateTask(id: string, updates: Partial<ScheduledTask>): boolean {
    const task = this.tasks.get(id);
    if (!task) return false;

    const updatedTask = { ...task, ...updates };
    this.tasks.set(id, updatedTask);

    // Reschedule if enabled state changed
    if (updates.enabled !== undefined || updates.schedule) {
      this.cancelTask(id);
      if (updatedTask.enabled) {
        this.scheduleTask(updatedTask);
      }
    }

    return true;
  }

  deleteTask(id: string): boolean {
    this.cancelTask(id);
    return this.tasks.delete(id);
  }

  private scheduleTask(task: ScheduledTask): void {
    const delay = this.calculateDelay(task.schedule);
    if (delay === null) return;

    task.nextRun = Date.now() + delay;

    const timer = setTimeout(async () => {
      await this.executeTask(task);

      // Reschedule if recurring
      if (task.schedule.type !== 'once' && task.enabled) {
        this.scheduleTask(task);
      }
    }, delay);

    this.timers.set(task.id, timer);
  }

  private cancelTask(id: string): void {
    const timer = this.timers.get(id);
    if (timer) {
      clearTimeout(timer);
      this.timers.delete(id);
    }
  }

  private calculateDelay(schedule: TaskSchedule): number | null {
    const now = Date.now();

    switch (schedule.type) {
      case 'once':
        const targetTime = typeof schedule.value === 'number'
          ? schedule.value
          : new Date(schedule.value).getTime();
        const delay = targetTime - now;
        return delay > 0 ? delay : null;

      case 'interval':
        return typeof schedule.value === 'number'
          ? schedule.value
          : parseInt(String(schedule.value), 10);

      case 'daily':
        return this.getDelayToTime(schedule.value as string);

      case 'weekly':
        return this.getDelayToWeekday(schedule.value as string);

      case 'cron':
        return this.parseCronDelay(schedule.value as string);

      default:
        return null;
    }
  }

  private getDelayToTime(timeStr: string): number {
    const [hours, minutes] = timeStr.split(':').map(Number);
    const now = new Date();
    const target = new Date();
    target.setHours(hours, minutes, 0, 0);

    if (target.getTime() <= now.getTime()) {
      target.setDate(target.getDate() + 1);
    }

    return target.getTime() - now.getTime();
  }

  private getDelayToWeekday(config: string): number {
    const [day, time] = config.split(' ');
    const [hours, minutes] = time.split(':').map(Number);
    const dayMap: Record<string, number> = {
      sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6
    };

    const targetDay = dayMap[day.toLowerCase()] ?? 0;
    const now = new Date();
    const target = new Date();
    target.setHours(hours, minutes, 0, 0);

    const currentDay = now.getDay();
    let daysUntil = targetDay - currentDay;
    if (daysUntil < 0 || (daysUntil === 0 && target.getTime() <= now.getTime())) {
      daysUntil += 7;
    }

    target.setDate(target.getDate() + daysUntil);
    return target.getTime() - now.getTime();
  }

  private parseCronDelay(cronExpr: string): number {
    // Simplified cron parser - handles basic patterns
    // Full cron: minute hour dayOfMonth month dayOfWeek
    const parts = cronExpr.split(' ');
    if (parts.length < 5) return 60000; // Default to 1 minute

    const now = new Date();
    const target = new Date();

    const [minute, hour] = parts;

    if (minute !== '*') {
      target.setMinutes(parseInt(minute, 10));
    }
    if (hour !== '*') {
      target.setHours(parseInt(hour, 10));
    }

    target.setSeconds(0);
    target.setMilliseconds(0);

    if (target.getTime() <= now.getTime()) {
      if (hour === '*') {
        target.setHours(target.getHours() + 1);
      } else {
        target.setDate(target.getDate() + 1);
      }
    }

    return target.getTime() - now.getTime();
  }

  private async executeTask(task: ScheduledTask): Promise<void> {
    const execution: TaskExecution = {
      taskId: task.id,
      startTime: Date.now(),
      success: false,
    };

    try {
      const handler = this.taskHandlers.get(task.type);
      if (handler) {
        execution.result = await handler(task.config);
        execution.success = true;
      } else {
        throw new Error(`No handler for task type: ${task.type}`);
      }
    } catch (error) {
      execution.error = String(error);
    } finally {
      execution.endTime = Date.now();
      task.lastRun = execution.startTime;

      this.executionHistory.push(execution);
      // Keep only last 100 executions
      if (this.executionHistory.length > 100) {
        this.executionHistory = this.executionHistory.slice(-100);
      }
    }
  }

  getExecutionHistory(taskId?: string): TaskExecution[] {
    if (taskId) {
      return this.executionHistory.filter(e => e.taskId === taskId);
    }
    return this.executionHistory;
  }

  registerTaskHandler(type: TaskType, handler: (config: any) => Promise<any>): void {
    this.taskHandlers.set(type, handler);
  }

  // Quick helpers
  scheduleOnce(name: string, type: TaskType, config: any, runAt: Date | number): string {
    const id = `once-${Date.now()}`;
    this.addTask({
      id,
      name,
      type,
      config,
      schedule: { type: 'once', value: typeof runAt === 'number' ? runAt : runAt.getTime() },
      enabled: true,
      createdAt: Date.now(),
    });
    return id;
  }

  scheduleInterval(name: string, type: TaskType, config: any, intervalMs: number): string {
    const id = `interval-${Date.now()}`;
    this.addTask({
      id,
      name,
      type,
      config,
      schedule: { type: 'interval', value: intervalMs },
      enabled: true,
      createdAt: Date.now(),
    });
    return id;
  }

  scheduleDaily(name: string, type: TaskType, config: any, time: string): string {
    const id = `daily-${Date.now()}`;
    this.addTask({
      id,
      name,
      type,
      config,
      schedule: { type: 'daily', value: time },
      enabled: true,
      createdAt: Date.now(),
    });
    return id;
  }

  start(): void {
    // Schedule all enabled tasks
    for (const task of this.tasks.values()) {
      if (task.enabled) {
        this.scheduleTask(task);
      }
    }
  }

  stop(): void {
    // Cancel all timers
    for (const id of this.timers.keys()) {
      this.cancelTask(id);
    }
  }
}

export const scheduler = new SchedulerService();
