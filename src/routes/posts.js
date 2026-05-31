import { Router } from 'express';
import prisma from '../utils/prisma.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

// 获取帖子列表
router.get('/', async (req, res) => {
  try {
    const { circleId } = req.query;
    const where = circleId ? { circleId: parseInt(circleId) } : {};
    const posts = await prisma.post.findMany({
      where: { ...where, published: true },
      include: {
        author: { select: { id: true, username: true, avatar: true } },
        _count: { select: { comments: true } }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.json(posts);
  } catch (err) {
    res.status(500).json({ error: '获取帖子列表失败' });
  }
});

// 获取单个帖子
router.get('/:id', async (req, res) => {
  try {
    const post = await prisma.post.findUnique({
      where: { id: parseInt(req.params.id) },
      include: {
        author: { select: { id: true, username: true, avatar: true } },
        comments: {
          include: { author: { select: { id: true, username: true, avatar: true } } },
          orderBy: { createdAt: 'asc' }
        }
      }
    });
    if (!post) return res.status(404).json({ error: '帖子不存在' });
    res.json(post);
  } catch (err) {
    res.status(500).json({ error: '获取帖子详情失败' });
  }
});

// 创建帖子（需登录）
router.post('/', authenticate, async (req, res) => {
  try {
    const { title, content, circleId } = req.body;
    const post = await prisma.post.create({
      data: { title, content, circleId: circleId || null, authorId: req.userId, published: true }
    });
    res.status(201).json(post);
  } catch (err) {
    res.status(500).json({ error: '创建帖子失败' });
  }
});

// 评论帖子（需登录）
router.post('/:id/comments', authenticate, async (req, res) => {
  try {
    const { content } = req.body;
    const comment = await prisma.comment.create({
      data: { content, postId: parseInt(req.params.id), authorId: req.userId }
    });
    res.status(201).json(comment);
  } catch (err) {
    res.status(500).json({ error: '评论失败' });
  }
});

export default router;
