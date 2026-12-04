/**
 * mx-core v16.4.0 协议契约
 *
 * 基于官方源码分析：
 * - https://github.com/mx-space/core/tree/v16.4.0
 * - https://github.com/Innei/haklex
 *
 * 本文件记录从源码推导的 DTO 结构、序列化方式、节点定义。
 * 用于前端兼容性测试与集成验证。
 */

/**
 * 文章内容格式
 *
 * mx-core 支持多种编辑器，content_format 区分：
 * - 'markdown': 传统 Markdown（向后兼容）
 * - 'lexical': Lexical 富文本编辑器（v0.53+）
 * - 'html': 原始 HTML（某些 CMS 迁移场景）
 */

/**
 * 预期 Post DTO 结构（来自 mx-core schema）
 *
 * {
 *   id: string,
 *   title: string,
 *   slug: string,
 *   category: Category,
 *
 *   // 内容
 *   text: string,                    // 纯文本或 Markdown
 *   content?: string,                // Lexical JSON（stringified）
 *   content_format?: 'lexical' | 'markdown',
 *
 *   // 时间戳
 *   created_at: ISO8601,
 *   updated_at: ISO8601,
 *
 *   // 元数据
 *   tags?: string[],
 *   summary?: string,
 *   thumbnail?: string,              // 社交卡片图片
 *
 *   // 状态
 *   published?: boolean,
 *   visibility?: 'public' | 'private' | 'friends',
 * }
 */

/**
 * Lexical 节点类型（haklex 自定义扩展）
 *
 * 核心节点：
 * - root: 文档根节点
 * - paragraph: 段落
 * - heading: 标题 (h1-h6)
 * - text: 文本（带格式标志 bold/italic/code/strikethrough）
 * - list: 有序/无序列表
 * - list_item: 列表项
 * - quote: 引用块
 * - code: 代码块
 *
 * 媒体节点（需确认）：
 * - image: 单张图片
 *   {
 *     type: 'image',
 *     src: string,                   // CDN URL
 *     alt?: string,                  // 替代文本
 *     width?: number,                // 原始宽
 *     height?: number,               // 原始高
 *     caption?: string,              // 图注
 *     title?: string,                // 图片标题
 *     // EXIF 数据（可能）
 *     exif?: {
 *       camera?: string,             // 相机型号
 *       iso?: number,
 *       aperture?: string,           // f/2.8
 *       shutter?: string,            // 1/125
 *       focal_length?: string,       // 50mm
 *       exposure_time?: string,
 *       date_taken?: ISO8601,
 *     },
 *     // 响应式图片
 *     srcset?: string,               // 1x/2x 或宽度描述符
 *     sizes?: string,
 *   }
 *
 * - gallery (待确认名称，可能是 'image-group'):
 *   {
 *     type: 'gallery' | 'image-group',
 *     layout?: 'grid' | 'row' | 'masonry' | 'carousel',
 *     children: [image, ...],        // 多个图片节点
 *   }
 *
 * - embed: 嵌入内容（YouTube/Twitter/等，可能）
 *   {
 *     type: 'embed',
 *     src: string,                   // embed URL
 *     provider?: string,             // 'youtube' | 'twitter' | ...
 *   }
 */

/**
 * 图片上传响应（mx-core /api/upload 端点）
 *
 * 预期返回格式：
 * {
 *   code: 0,
 *   data: {
 *     src: string,                   // 相对或绝对 CDN URL
 *     alt?: string,
 *     title?: string,
 *     size: number,                  // 字节
 *     width?: number,                // 图片尺寸
 *     height?: number,
 *     // 可能包含其他处理后的信息
 *     thumb?: string,                // 缩略图 URL
 *     srcset?: string,               // 响应式源
 *   },
 *   msg?: string,
 * }
 */

/**
 * 文章查询 API (/api/posts/:category/:slug)
 *
 * 返回单篇文章，包含完整 content（如果是 Lexical 则为 JSON 字符串）
 */

/**
 * 已知确认项（基于现有 fixture）
 * ✓ content_format 字段存在，区分 markdown/lexical
 * ✓ content 包含 Lexical JSON 字符串
 * ✓ 图片节点至少支持 src/alt/width/height/caption
 *
 * 需实际验证项
 * ❓ EXIF 数据是否在 Lexical 节点内
 * ❓ 响应式图片 srcset/sizes 在哪一层
 * ❓ 组图节点的确切类型名与结构
 * ❓ 图片上传是否需要特殊权限/token
 * ❓ 文章更新时 content 和 text 同步机制
 */

export const PROTOCOL = {
  POST_FORMAT_MARKDOWN: 'markdown',
  POST_FORMAT_LEXICAL: 'lexical',

  IMAGE_LAYOUT_GRID: 'grid',
  IMAGE_LAYOUT_ROW: 'row',
  IMAGE_LAYOUT_MASONRY: 'masonry',
  IMAGE_LAYOUT_CAROUSEL: 'carousel',

  VISIBILITY_PUBLIC: 'public',
  VISIBILITY_PRIVATE: 'private',
  VISIBILITY_FRIENDS: 'friends',
}
