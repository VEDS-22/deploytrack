import mongoose from 'mongoose';
import Deployment, { ENVIRONMENTS, STATUSES } from '../models/Deployment.js';

// Escape special characters so user input is safe inside a regex
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// POST /api/deployments
export const createDeployment = async (req, res, next) => {
  try {
    const { serviceName, version, environment, status, notes, deployedAt } = req.body;

    const deployment = await Deployment.create({
      user: req.user._id,
      serviceName,
      version,
      environment,
      status,
      notes,
      deployedAt,
    });

    res.status(201).json({ success: true, data: deployment });
  } catch (error) {
    next(error);
  }
};

// GET /api/deployments?search=&status=&environment=&page=&limit=
export const getDeployments = async (req, res, next) => {
  try {
    const { search, status, environment } = req.query;
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);

    const filter = { user: req.user._id };

    if (status) {
      if (!STATUSES.includes(status)) {
        res.status(400);
        throw new Error('Invalid status filter');
      }
      filter.status = status;
    }

    if (environment) {
      if (!ENVIRONMENTS.includes(environment)) {
        res.status(400);
        throw new Error('Invalid environment filter');
      }
      filter.environment = environment;
    }

    if (search) {
      filter.serviceName = { $regex: escapeRegex(search), $options: 'i' };
    }

    const total = await Deployment.countDocuments(filter);
    const deployments = await Deployment.find(filter)
      .sort({ deployedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.json({
      success: true,
      data: deployments,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/deployments/stats
export const getStats = async (req, res, next) => {
  try {
    const byStatus = await Deployment.aggregate([
      { $match: { user: new mongoose.Types.ObjectId(req.user._id) } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    const stats = { total: 0, in_progress: 0, success: 0, failed: 0, rolled_back: 0 };
    byStatus.forEach((item) => {
      stats[item._id] = item.count;
      stats.total += item.count;
    });

    const finished = stats.success + stats.failed + stats.rolled_back;
    stats.successRate = finished ? Math.round((stats.success / finished) * 100) : 0;

    res.json({ success: true, data: stats });
  } catch (error) {
    next(error);
  }
};

// GET /api/deployments/:id
export const getDeployment = async (req, res, next) => {
  try {
    const deployment = await Deployment.findOne({ _id: req.params.id, user: req.user._id });

    if (!deployment) {
      res.status(404);
      throw new Error('Deployment not found');
    }

    res.json({ success: true, data: deployment });
  } catch (error) {
    next(error);
  }
};

// PUT /api/deployments/:id
export const updateDeployment = async (req, res, next) => {
  try {
    const deployment = await Deployment.findOne({ _id: req.params.id, user: req.user._id });

    if (!deployment) {
      res.status(404);
      throw new Error('Deployment not found');
    }

    const fields = ['serviceName', 'version', 'environment', 'status', 'notes', 'deployedAt'];
    fields.forEach((field) => {
      if (req.body[field] !== undefined) deployment[field] = req.body[field];
    });

    const updated = await deployment.save(); // runs schema validation
    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/deployments/:id
export const deleteDeployment = async (req, res, next) => {
  try {
    const deployment = await Deployment.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!deployment) {
      res.status(404);
      throw new Error('Deployment not found');
    }

    res.json({ success: true, message: 'Deployment deleted' });
  } catch (error) {
    next(error);
  }
};