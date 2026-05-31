import { Router } from 'express';
import prisma from '../utils/prisma.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

// 获取所有公开圈子
router.get('/', async (req, res) => {
  try {
    const circles = await prisma.circle.findMany({
      include: { _count: { select: { members: true, posts: true } } }
    });
    res.json(circles);
  } catch (err) {
    res.status(500).json({ error: '获取圈子列表失败' });
  }
});

// 获取单个圈子详情
router.get('/:id', async (req, res) => {
  try {
    const circle = await prisma.circle.findUnique({
      where: { id: parseInt(req.params.id) },
      include: {
        owner: { select: { id: true, username: true, avatar: true } },
        _count: { select: { members: true, posts: true } }
      }
    });
    if (!circle) return res.status(404).json({ error: '圈子不存在' });
    res.json(circle);
  } catch (err) {
    res.status(500).json({ error: '获取圈子详情失败' });
  }
});

// 创建圈子（需登录）
router.post('/', authenticate, async (req, res) => {
  try {
    const { name, description, coverImage } = req.body;
    const circle = await prisma.circle.create({
      data: { name, description, coverImage, ownerId: req.userId }
    });
    // 创建者自动成为成员
    await prisma.circleMember.create({
      data: { circleId: circle.id, userId: req.userId, role: 'owner' }
    });
    res.status(201).json(circle);
  } catch (err) {
    res.status(500).json({ error: '创建圈子失败', detail: err.message });
  }
});

// 加入圈子（需登录）
router.post('/:id/join', authenticate, async (req, res) => {
  try {
    const circleId = parseInt(req.params.id);
    const existing = await prisma.circleMember.findUnique({
      where: { circleId_userId: { circleId, userId: req.userId } }
    });
    if (existing) return res.status(400).json({ error: '已经是成员了' });

    await prisma.circleMember.create({
      data: { circleId, userId: req.userId }
    });
    res.json({ message: '加入成功' });
  } catch (err) {
    res.status(500).json({ error: '加入圈子失败' });
  }
});

export default router;
