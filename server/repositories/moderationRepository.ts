import { SYSTEM_CONFIG_KEY } from '../constants/index.ts';
import {
  AuditEventModel,
  ReportModel,
  SystemConfigModel,
  type AuditEventDoc,
  type ReportDoc,
  type SystemConfigDoc,
} from '../models/index.ts';

export const moderationRepository = {
  async getSystemConfig(): Promise<SystemConfigDoc> {
    let config = await SystemConfigModel.findOne({ key: SYSTEM_CONFIG_KEY });
    if (!config) {
      config = await SystemConfigModel.create({
        key: SYSTEM_CONFIG_KEY,
        moderatorPasscodeHash: null,
        nextReportNumber: 410,
      });
    }
    return config;
  },

  async allocateNextReportCode(): Promise<string> {
    const updated = await SystemConfigModel.findOneAndUpdate(
      { key: SYSTEM_CONFIG_KEY },
      { $inc: { nextReportNumber: 1 } },
      { returnDocument: 'before', upsert: true }
    );
    const num = updated ? updated.nextReportNumber : 410;
    return `#RC-${num}`;
  },

  async findPendingReportByTarget(targetId: string): Promise<ReportDoc | null> {
    return ReportModel.findOne({ targetId, status: 'pending' });
  },

  async findReportById(id: string): Promise<ReportDoc | null> {
    return ReportModel.findOne({ id });
  },

  async listPendingReports(): Promise<ReportDoc[]> {
    return ReportModel.find({ status: 'pending' }).sort({ createdAt: -1 });
  },

  async createReport(input: {
    id: string;
    code: string;
    targetType: 'review' | 'comment' | 'user';
    targetId: string;
    targetSummary: string;
    targetAuthorId?: string;
    targetAuthorName?: string;
    excerpt: string;
    category: string;
    reporterIds: string[];
    suggestedReason: string;
  }): Promise<ReportDoc> {
    return ReportModel.create({
      ...input,
      reporterCount: input.reporterIds.length,
      status: 'pending',
    });
  },

  async saveReport(report: ReportDoc): Promise<ReportDoc> {
    return report.save();
  },

  async listAuditEvents(limit = 100): Promise<AuditEventDoc[]> {
    return AuditEventModel.find({}).sort({ createdAt: -1 }).limit(limit);
  },

  async createAuditEvent(input: {
    id: string;
    timestamp: string;
    action: string;
    reason: string;
    actor: string;
    actorId?: string;
    actorRole?: string;
    targetSummary?: string;
    requestId?: string;
  }): Promise<AuditEventDoc> {
    return AuditEventModel.create(input);
  },
};
