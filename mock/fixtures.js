/**
 * 夜航模板示例数据（demo）。
 *
 * 只在 YEHANG_DEMO=1 时用：不连生产库、不碰生产接口，也不含任何真实账号、
 * 密钥、留言或私人数据。人物「司南」、文章、友链全部是虚构的占位内容。
 *
 * 这些字段名刻意贴近 mx-core 的表结构（created_at / category_id / ref_type…），
 * 这样本地数据层可以按同一套查询形状交给页面，页面代码不用为本地预览改口。
 */

export const ABOUT_PAGE_ID = '1'
export const GUESTBOOK_PAGE_ID = '2'

export const site = {
  title: '夜航',
  description: '夜里写点东西的地方。',
  author: '司南',
  icon: '',
}

export const owner = {
  name: '司南',
  displayName: '司南',
  avatar: '',
  mail: '',
  introduce: '夜里写的，都放这儿。',
}

export const categories = [
  { id: '1', name: '随笔', slug: 'essay' },
  { id: '2', name: '技术', slug: 'tech' },
]

const post1Text = [
  '帘子是从上往下落的。',
  '',
  '先是一条线，细得几乎看不见；再往下，线密起来，光被筛成一层薄灰。站在屏幕前的人会以为那是一块布，其实只是很多根线在同一个地方停了一下。',
  '',
  '我把它留在首页，不为好看。夜里写字的人需要一个东西挡在门口，提醒自己慢一点。',
  '',
  '![帘子落下来](/mock/curtain.png)',
].join('\n')

const post2Text = [
  '立冬。',
  '',
  '今天没有风，窗玻璃上有一层很薄的雾。我用手指划开一小块，看见楼下的树还站着。',
  '',
  '节气是写给地看的，不是写给人看的。人只是顺便抬头。',
].join('\n')

const post3Text = [
  '出门的时候忘了关灯。',
  '',
  '回来已经是后半夜，那盏灯还亮着，像有人替我坐在那里。桌上摊着昨晚没写完的纸，笔帽没有盖。',
  '',
  '我把灯关掉，又打开。屋子里需要一点不是从屏幕来的光。',
  '',
  '明天也要这样。',
].join('\n')

const post4Text = [
  '## 起点',
  '',
  '字体一直问 Google 要。首屏先等 CSS，再等字体，手机上最贵的是那一段空白。',
  '',
  '## 做法',
  '',
  '只留站上用到的字，切成一个 woff2，文件名带内容哈希。',
  '',
  '```js',
  "const font = '/font/noto-serif-sc.76636729.woff2'",
  '```',
  '',
  '## 结果',
  '',
  '首页少了一个外部域名，字体文件从 1.3MB 降到 485KB。慢速 4G 下，第一行字早了半秒。',
].join('\n')

const post5Text = [
  '楼下那盏路灯，今晚亮得比平时早。',
  '',
  '我坐在窗边写字，写了两行就停。玻璃上映出屋里的灯，和窗外那盏并排，像同一句话说了两遍。',
  '',
  '第二盏灯不是给我照路的，是让我知道，屋里也有人醒着。',
  '',
  '我还不想忘记。',
].join('\n')

const post6Text = [
  '## 为什么',
  '',
  '友链原来是一列名字。列是直的，人和人之间没有距离。',
  '',
  '## 怎么排',
  '',
  '中间放本站，朋友按加入顺序落在外面。名字挂在轨道外侧，线只连到名字前面就停。',
  '',
  '## 转',
  '',
  '星图慢慢转。停在哪颗星上，就有一道光飞过去。',
].join('\n')

const post7Text = [
  '风从北边来，带着一点土腥味。',
  '',
  '我把窗关小，留一条缝。缝里的风会响，像有人在很远的地方吹口哨。',
  '',
  '写到这里，风停了。',
].join('\n')

const post8Text = [
  '抽屉里有一支旧钢笔，笔尖已经分叉。',
  '',
  '高中时用它抄过一整本诗。后来换了键盘，它就一直躺着，墨囊干在里头。',
  '',
  '我没有扔。有些东西不写，也在。',
].join('\n')

const post9Text = [
  '第一场雪落在夜里，没人看见。',
  '',
  '早上推开窗，楼顶白了一层，像纸被谁轻轻压过。',
  '',
  '雪化得很快。到中午，只剩下背阴处那一小片。',
].join('\n')

const post10LexicalContent = JSON.stringify({
  root: {
    type: 'root',
    children: [
      {
        type: 'paragraph',
        children: [
          {
            type: 'text',
            text: '摄影那天，光线特别好。',
          },
        ],
      },
      {
        type: 'paragraph',
        children: [
          {
            type: 'text',
            text: '早上六点出门，一个人爬到山顶。雾还没完全散开，太阳从东边推上来，把云都照红了。',
          },
        ],
      },
      {
        type: 'paragraph',
        children: [
          {
            type: 'text',
            text: '我架好三脚架，装上镜头。这一切都很慢，但必须这样。急着按快门的人，永远拍不到真正的东西。',
          },
        ],
      },
      {
        type: 'image',
        src: '/mock/photo-1.svg',
        alt: '山顶日出，红色的云',
        width: 1200,
        height: 800,
        caption: '清晨六点，东方山顶',
      },
      {
        type: 'paragraph',
        children: [
          {
            type: 'text',
            text: '第一张拍下来，检查背面屏幕，觉得还差点什么。再等十分钟，光线又变了。',
          },
        ],
      },
      {
        type: 'heading',
        tag: 'h2',
        children: [
          {
            type: 'text',
            text: '关于光',
          },
        ],
      },
      {
        type: 'paragraph',
        children: [
          {
            type: 'text',
            text: '摄影只是在记录光的流动。镜头不重要，构图也其次，最重要的永远是那一刻的光怎么落在被摄物上。',
          },
        ],
      },
      {
        type: 'paragraph',
        children: [
          {
            type: 'text',
            text: '有的人用相机，有的人用手机。技术改变了，但光没有变。好的光永远自己说话。',
          },
        ],
      },
      {
        type: 'paragraph',
        children: [
          {
            type: 'text',
            text: '同一件事的几个角度，排在一起叫组图。图注写在每张下面，不必再一张张解释。',
          },
        ],
      },
      {
        type: 'gallery',
        layout: 'grid',
        aspect: '4:3',
        fit: 'cover',
        images: [
          {
            src: '/mock/photo-2.svg',
            alt: '树叶上的露珠，逆光',
            caption: '逆光拍摄，露珠有了生命',
          },
          {
            src: '/mock/photo-3.svg',
            alt: '窗边的光，落在纸上',
            caption: '窗边的光，落在纸上',
          },
        ],
      },
      {
        type: 'paragraph',
        children: [
          {
            type: 'text',
            text: '下山时已经是中午。存储卡里有三百多张，其中也许只有五张真正拍到了我想要的。这就是摄影——',
          },
          {
            type: 'text',
            text: '大部分时间是等待，少部分时间才是创作。',
            format: 2,
          },
        ],
      },
      {
        type: 'paragraph',
        children: [
          {
            type: 'text',
            text: '不过只要有那一两张好的，整个清晨都值得。',
          },
        ],
      },
    ],
  },
})

const post10Text = `摄影那天，光线特别好。

早上六点出门，一个人爬到山顶。雾还没完全散开，太阳从东边推上来，把云都照红了。

我架好三脚架，装上镜头。这一切都很慢，但必须这样。急着按快门的人，永远拍不到真正的东西。

第一张拍下来，检查背面屏幕，觉得还差点什么。再等十分钟，光线又变了。

## 关于光

摄影只是在记录光的流动。镜头不重要，构图也其次，最重要的永远是那一刻的光怎么落在被摄物上。

有的人用相机，有的人用手机。技术改变了，但光没有变。好的光永远自己说话。

下山时已经是中午。存储卡里有三百多张，其中也许只有五张真正拍到了我想要的。这就是摄影——大部分时间是等待，少部分时间才是创作。

不过只要有那一两张好的，整个清晨都值得。`

export const posts = [
  {
    id: '101',
    title: '帘子',
    slug: 'lianzi',
    summary: '',
    text: post1Text,
    category_id: '1',
    created_at: '2026-12-02T22:10:00+08:00',
    modified_at: '2026-12-02T22:10:00+08:00',
    tags: ['夜', '记'],
    is_published: true,
    pin_at: null,
    images: [],
  },
  {
    id: '102',
    title: '立冬',
    slug: 'lidong',
    summary: '',
    text: post2Text,
    category_id: '1',
    created_at: '2026-11-28T21:40:00+08:00',
    modified_at: '2026-11-28T21:40:00+08:00',
    tags: ['节气', '窗'],
    is_published: true,
    pin_at: null,
    images: [],
  },
  {
    id: '103',
    title: '把灯留在桌上',
    slug: 'ba-deng-liu-zai-zhuo-shang',
    summary: '',
    text: post3Text,
    category_id: '1',
    created_at: '2026-11-22T23:55:00+08:00',
    modified_at: '2026-11-22T23:55:00+08:00',
    tags: ['灯', '夜'],
    is_published: true,
    pin_at: null,
    images: [],
  },
  {
    id: '104',
    title: '字体是怎么搬回自己家的',
    slug: 'ziti-ban-hui-zi-ji-jia',
    summary: '把字体从 Google 搬回自己服务器，首屏少了一截等待。',
    text: post4Text,
    category_id: '2',
    created_at: '2026-11-18T20:20:00+08:00',
    modified_at: '2026-11-19T00:10:00+08:00',
    tags: ['字体', '性能'],
    is_published: true,
    pin_at: null,
    images: [],
  },
  {
    id: '105',
    title: '夜里的第二盏灯',
    slug: 'ye-li-de-di-er-zhan-deng',
    summary: '',
    text: post5Text,
    category_id: '1',
    created_at: '2026-11-12T23:30:00+08:00',
    modified_at: '2026-11-12T23:30:00+08:00',
    tags: ['灯', '窗'],
    is_published: true,
    pin_at: null,
    images: [],
  },
  {
    id: '106',
    title: '一张星图',
    slug: 'yi-zhang-xing-tu',
    summary: '把友链画成一张会转的星图，名字留在轨道外面。',
    text: post6Text,
    category_id: '2',
    created_at: '2026-11-06T19:05:00+08:00',
    modified_at: '2026-11-06T19:05:00+08:00',
    tags: ['友链', '星图'],
    is_published: true,
    pin_at: null,
    images: [],
  },
  {
    id: '107',
    title: '风从北边来',
    slug: 'feng-cong-bei-bian-lai',
    summary: '',
    text: post7Text,
    category_id: '1',
    created_at: '2026-11-02T22:45:00+08:00',
    modified_at: '2026-11-02T22:45:00+08:00',
    tags: ['风'],
    is_published: true,
    pin_at: null,
    images: [],
  },
  {
    id: '108',
    title: '旧钢笔',
    slug: 'jiu-gang-bi',
    summary: '',
    text: post8Text,
    category_id: '1',
    created_at: '2026-10-28T21:15:00+08:00',
    modified_at: '2026-10-28T21:15:00+08:00',
    tags: ['旧物'],
    is_published: true,
    pin_at: null,
    images: [],
  },
  {
    id: '109',
    title: '第一场雪',
    slug: 'di-yi-chang-xue',
    summary: '',
    text: post9Text,
    category_id: '1',
    created_at: '2026-10-20T08:30:00+08:00',
    modified_at: '2026-10-20T08:30:00+08:00',
    tags: ['雪', '窗'],
    is_published: true,
    pin_at: null,
    images: [],
  },
  {
    id: '110',
    title: '光的记录',
    slug: 'guang-de-ji-lu',
    summary: '山顶日出，一次摄影的日记。记录光的流动和等待的艺术。',
    text: post10Text,
    content: post10LexicalContent,
    content_format: 'lexical',
    category_id: '1',
    created_at: '2026-12-05T06:30:00+08:00',
    modified_at: '2026-12-05T06:30:00+08:00',
    tags: ['摄影', '光'],
    is_published: true,
    pin_at: null,
    images: ['/mock/photo-1.svg', '/mock/photo-2.svg'],
  },
]

/** 全量译文：标题都翻，正文只给 1 / 2 / 4 三篇——其余文章切语言时标题会换、正文保持中文。 */
const full = (id, lang, title, text, at) => ({
  ref_id: id,
  ref_type: 'post',
  lang,
  title,
  text,
  created_at: at,
})

export const translations = [
  full(
    '101',
    'ja-JP',
    '幕',
    [
      '幕は上から下へ落ちてくる。',
      '',
      '最初は一本の線で、ほとんど見えない。下へ行くほど線が密になり、光は薄い灰色に漉される。画面の前に立つ人はそれを布だと思うだろう。でも本当は、たくさんの線が同じ場所で少しだけ止まっているだけだ。',
      '',
      'それをトップページに残したのは、見た目のためではない。夜に書く人には、入口に何か一枚挟んで、少しゆっくりするように促すものが必要なのだ。',
    ].join('\n'),
    '2026-12-03T10:00:00+08:00'
  ),
  full(
    '101',
    'ko-KR',
    '장막',
    [
      '장막은 위에서 아래로 내려온다.',
      '',
      '처음에는 거의 보이지 않을 만큼 가는 선 하나. 아래로 내려갈수록 선이 촘촘해지고, 빛은 얇은 회색으로 걸러진다. 화면 앞에 선 사람은 그것을 천이라고 생각하겠지만, 사실은 수많은 선이 같은 자리에서 잠깐 멈춘 것뿐이다.',
      '',
      '그것을 첫 화면에 남긴 것은 보기 좋으라고가 아니다. 밤에 글을 쓰는 사람에게는 문 앞에 무언가 하나를 세워 두고, 조금 천천히 하라고 일러 주는 물건이 필요하다.',
    ].join('\n'),
    '2026-12-03T10:01:00+08:00'
  ),
  full(
    '101',
    'en-US',
    'The Curtain',
    [
      'The curtain falls from top to bottom.',
      '',
      'First a single line, so thin it is almost invisible; lower down the lines thicken, and the light is sifted into a pale grey. Someone standing before the screen would take it for cloth. It is only many lines pausing for a moment in the same place.',
      '',
      'I kept it on the homepage, and not for looks. A person writing at night needs something at the door, telling them to go slower.',
    ].join('\n'),
    '2026-12-03T10:02:00+08:00'
  ),
  full(
    '102',
    'ja-JP',
    '立冬',
    [
      '立冬。',
      '',
      '今日は風がない。窓ガラスに薄い霧がかかっていた。指で小さく拭うと、下の木がまだ立っているのが見えた。',
      '',
      '節気は地に向けて書かれたもので、人に向けて書かれたものではない。人はただ、ついでに顔を上げるだけだ。',
    ].join('\n'),
    '2026-11-29T09:00:00+08:00'
  ),
  full(
    '102',
    'ko-KR',
    '입동',
    [
      '입동.',
      '',
      '오늘은 바람이 없다. 창유리에 아주 얇은 김이 서렸다. 손가락으로 작은 부분을 닦아 내자 아래층 나무가 아직 서 있는 것이 보였다.',
      '',
      '절기는 땅에게 쓴 것이지 사람에게 쓴 것이 아니다. 사람은 그저 곁들여 고개를 들 뿐이다.',
    ].join('\n'),
    '2026-11-29T09:01:00+08:00'
  ),
  full(
    '102',
    'en-US',
    'Beginning of Winter',
    [
      'Beginning of Winter.',
      '',
      'No wind today. A thin fog lay on the window glass. I wiped a small patch with my finger and saw the trees below, still standing.',
      '',
      'The solar terms are written for the ground, not for people. People only happen to look up.',
    ].join('\n'),
    '2026-11-29T09:02:00+08:00'
  ),
  full(
    '104',
    'ja-JP',
    'フォントを自分の家に連れ戻すまで',
    [
      '## 起点',
      '',
      'フォントはずっと Google に頼んでいた。最初の画面はまず CSS を待ち、次にフォントを待つ。スマホでいちばん高いのは、その空白の時間だ。',
      '',
      '## 做法',
      '',
      'サイトで使う文字だけを残し、一つの woff2 に切る。ファイル名に内容のハッシュを入れる。',
      '',
      '```js',
      "const font = '/font/noto-serif-sc.76636729.woff2'",
      '```',
      '',
      '## 结果',
      '',
      '最初の画面から外部ドメインが一つ消え、フォントは 1.3MB から 485KB になった。低速の 4G でも、最初の行が半秒早く出る。',
    ].join('\n'),
    '2026-11-19T10:00:00+08:00'
  ),
  full(
    '104',
    'ko-KR',
    '폰트를 제 집으로 데려오기까지',
    [
      '## 起点',
      '',
      '폰트는 늘 Google에 물어봐야 했다. 첫 화면은 먼저 CSS를 기다리고, 다음은 폰트를 기다린다. 휴대폰에서 가장 비싼 것은 그 빈 시간이다.',
      '',
      '## 做法',
      '',
      '사이트에서 쓰는 글자만 남겨 하나의 woff2로 자른다. 파일 이름에 내용 해시를 넣는다.',
      '',
      '```js',
      "const font = '/font/noto-serif-sc.76636729.woff2'",
      '```',
      '',
      '## 结果',
      '',
      '첫 화면에서 외부 도메인이 하나 사라지고, 폰트는 1.3MB에서 485KB가 되었다. 느린 4G에서도 첫 줄이 반 초 빨리 나온다.',
    ].join('\n'),
    '2026-11-19T10:01:00+08:00'
  ),
  full(
    '104',
    'en-US',
    'How the Font Moved Back Home',
    [
      '## Starting point',
      '',
      'The font always had to ask Google. The first screen waits for CSS, then waits for the font. On a phone, that blank stretch is the most expensive part.',
      '',
      '## What I did',
      '',
      'Keep only the characters the site uses, cut them into one woff2, and put a content hash in the filename.',
      '',
      '```js',
      "const font = '/font/noto-serif-sc.76636729.woff2'",
      '```',
      '',
      '## Result',
      '',
      'One external domain disappeared from the first screen, and the font went from 1.3MB to 485KB. On slow 4G the first line arrives half a second earlier.',
    ].join('\n'),
    '2026-11-19T10:02:00+08:00'
  ),
  // 其余文章只有标题译文（正文留空 = 前台只切标题，不显示另一语正文）
  ...['103', '105', '106', '107', '108', '109'].flatMap((id, i) => {
    const meta = {
      '103': ['灯を机に残して', '불을 책상에 두고', 'Leave the Lamp on the Desk'],
      '105': ['夜の二つ目の灯', '밤의 두 번째 등불', 'The Second Lamp at Night'],
      '106': ['星図', '별자리 지도', 'A Star Map'],
      '107': ['北から風が来る', '북쪽에서 바람이 온다', 'Wind from the North'],
      '108': ['古い万年筆', '낡은 만년필', 'The Old Fountain Pen'],
      '109': ['初雪', '첫눈', 'First Snow'],
    }[id]
    return [
      { ref_id: id, ref_type: 'post', lang: 'ja-JP', title: meta[0], text: '', created_at: `2026-11-2${i}T10:00:00+08:00` },
      { ref_id: id, ref_type: 'post', lang: 'ko-KR', title: meta[1], text: '', created_at: `2026-11-2${i}T10:01:00+08:00` },
      { ref_id: id, ref_type: 'post', lang: 'en-US', title: meta[2], text: '', created_at: `2026-11-2${i}T10:02:00+08:00` },
    ]
  }),
  // 关于页译文（ref_type = page）
  {
    ref_id: ABOUT_PAGE_ID,
    ref_type: 'page',
    lang: 'ja-JP',
    title: '私について',
    text: [
      '昼は本を読み、夜は字を書く。遅いし、急いでもいない。',
      '',
      'ここには随筆を置く。ときどき、この場所をつくる手記も。広告も推薦アルゴリズムもない。来た人は自分で道を探す。',
      '',
      '何か言いたければ、記事の下に一言残していってほしい。名前を出したくなければ、伝言板へ。',
    ].join('\n'),
    created_at: '2026-11-25T10:00:00+08:00',
  },
  {
    ref_id: ABOUT_PAGE_ID,
    ref_type: 'page',
    lang: 'ko-KR',
    title: '나에 대하여',
    text: [
      '낮에는 책을 읽고 밤에는 글을 쓴다. 느리고, 서두르지도 않는다.',
      '',
      '여기에는 산문을 둔다. 가끔 이곳을 만드는 기록도. 광고도 추천 알고리즘도 없다. 온 사람은 스스로 길을 찾는다.',
      '',
      '하고 싶은 말이 있으면 글 아래에 한마디 남겨 주세요. 이름을 밝히고 싶지 않다면 방명록으로.',
    ].join('\n'),
    created_at: '2026-11-25T10:01:00+08:00',
  },
  {
    ref_id: ABOUT_PAGE_ID,
    ref_type: 'page',
    lang: 'en-US',
    title: 'About',
    text: [
      'I read in the daytime and write at night. Slowly, and without hurrying.',
      '',
      'Essays live here, and now and then a note about making this place. No ads, no recommendation algorithm. Visitors find their own way.',
      '',
      'If you want to say something, leave a line under a post. If you would rather not sign your name, use the guestbook.',
    ].join('\n'),
    created_at: '2026-11-25T10:02:00+08:00',
  },
]

export const summaries = [
  {
    ref_id: '104',
    lang: 'zh',
    summary: '把字体从 Google 搬回自己服务器，首屏少了一截等待。',
    created_at: '2026-11-19T11:00:00+08:00',
  },
  {
    ref_id: '104',
    lang: 'ja',
    summary: 'フォントを Google から自分のサーバーへ移し、最初の画面の待ち時間を短くした。',
    created_at: '2026-11-19T11:01:00+08:00',
  },
  {
    ref_id: '104',
    lang: 'ko',
    summary: '폰트를 Google에서 자체 서버로 옮겨 첫 화면의 기다림을 줄였다.',
    created_at: '2026-11-19T11:02:00+08:00',
  },
  {
    ref_id: '104',
    lang: 'en',
    summary: 'Moved the font from Google to my own server, cutting the wait on the first screen.',
    created_at: '2026-11-19T11:03:00+08:00',
  },
]

export const insights = [
  {
    ref_id: '104',
    lang: 'zh',
    content: '外部字体是首屏最贵的一段等待。\n只留用到的字，文件从 1.3MB 降到 485KB。\n文件名带内容哈希，可以永久缓存。',
    is_translation: false,
    created_at: '2026-11-19T11:10:00+08:00',
  },
]

export const pages = [
  {
    id: ABOUT_PAGE_ID,
    slug: 'about',
    title: '关于',
    text: [
      '白天读书，夜里写字。写得慢，也不着急。',
      '',
      '这里放散文，偶尔放一点做站的手记。没有广告，没有推荐算法，来的人自己找路。',
      '',
      '想说话，就在文章下面留一句；不想署名，去留言板。',
    ].join('\n'),
    modified_at: '2026-11-25T10:00:00+08:00',
  },
  {
    id: GUESTBOOK_PAGE_ID,
    slug: 'guestbook',
    title: '留言',
    text: '',
    modified_at: '2026-11-25T10:00:00+08:00',
  },
  {
    id: '3',
    slug: 'says',
    title: '一言的句子',
    text: [
      '黑夜给了我黑色的眼睛，我却用它寻找光明。 —— 顾城 《一代人》',
      '凡是过往，皆为序章。 —— 莎士比亚 《暴风雨》',
      '人生如逆旅，我亦是行人。 —— 苏轼 《临江仙》',
      '我知道这世界我无处容身，只是，你凭什么审判我的灵魂。 —— 加缪 《局外人》',
      '时间的威力实在无穷。',
      '我还不想忘记。',
      '晚上的云暗淡淡的，让人喜欢。',
      '又一个冬季，小熊还在看云。',
      '嗯嗯，谁能说睡觉不是和千万人拥抱呢？',
      '可除了缴费成功的短信，再无其他消息。',
    ].join('\n'),
    modified_at: '2026-11-25T10:00:00+08:00',
  },
]

export const links = [
  { id: '1', title: '北岸', url: 'https://example.com/beian', desc: '风大，字少。' },
  { id: '2', title: '落针', url: 'https://example.com/luozhen', desc: '记一些细碎的事。' },
  { id: '3', title: '白夜', url: 'https://example.com/baiye', desc: '把夜里的字留在白天看。' },
  { id: '4', title: '纸边', url: 'https://example.com/zhibian', desc: '书和旁注。' },
  { id: '5', title: '慢船', url: 'https://example.com/manchuan', desc: '走得很慢，但一直在走。' },
  { id: '6', title: '旧站台', url: 'https://example.com/jiuzhantai', desc: '等一班不来的车。' },
  { id: '7', title: '河湾', url: 'https://example.com/hewan', desc: '水声比人声多。' },
  { id: '8', title: '风铃', url: 'https://example.com/fengling', desc: '有风才响。' },
  { id: '9', title: '低空', url: 'https://example.com/dikong', desc: '飞得不高，看得清。' },
  { id: '10', title: '松针', url: 'https://example.com/songzhen', desc: '一座山里的日记。' },
]

export const comments = [
  {
    id: '9001',
    ref_type: 'page',
    ref_id: GUESTBOOK_PAGE_ID,
    author: '青芜',
    text: '夜里读到这里，想起老家的窗。',
    created_at: '2026-11-26T22:10:00+08:00',
    parent_comment_id: null,
    is_owner_reply: false,
    is_deleted: false,
    moderation_status: 'approved',
  },
  {
    id: '9002',
    ref_type: 'page',
    ref_id: GUESTBOOK_PAGE_ID,
    author: '司南',
    text: '窗还亮着就好。',
    created_at: '2026-11-26T22:30:00+08:00',
    parent_comment_id: '9001',
    is_owner_reply: true,
    is_deleted: false,
    moderation_status: 'approved',
  },
  {
    id: '9003',
    ref_type: 'page',
    ref_id: GUESTBOOK_PAGE_ID,
    author: '阿灯',
    text: '第二段写得慢，像真的。',
    created_at: '2026-11-27T09:05:00+08:00',
    parent_comment_id: null,
    is_owner_reply: false,
    is_deleted: false,
    moderation_status: 'approved',
  },
  {
    id: '9004',
    ref_type: 'page',
    ref_id: GUESTBOOK_PAGE_ID,
    author: '纸鱼',
    text: '来过了。',
    created_at: '2026-11-27T20:40:00+08:00',
    parent_comment_id: null,
    is_owner_reply: false,
    is_deleted: false,
    moderation_status: 'approved',
  },
]

/** 文章页留言（client 组件会走 /api/v3/comments/ref/:id，本地由 app/api/v3 兜住）。 */
export const postComments = {
  '101': [
    {
      id: '7001',
      author: '青芜',
      avatar: '/icon.png',
      text: '「帘子」这个说法很轻。',
      created_at: '2026-12-03T09:00:00+08:00',
      is_owner_reply: false,
      replies: [
        {
          id: '7002',
          author: '司南',
          avatar: '/icon.png',
          text: '轻一点好。',
          created_at: '2026-12-03T09:20:00+08:00',
          is_owner_reply: true,
        },
      ],
    },
  ],
  '104': [
    {
      id: '7101',
      author: '纸鱼',
      avatar: '/icon.png',
      text: '字体这一段我照着做了，确实快。',
      created_at: '2026-11-20T10:00:00+08:00',
      is_owner_reply: false,
      replies: [],
    },
  ],
}

export const commentI18n = [
  {
    comment_id: '9001',
    i18n: {
      ja: '夜にここを読んで、実家の窓を思い出した。',
      ko: '밤에 여기까지 읽다가 고향 집 창문이 떠올랐다.',
      en: 'Reading this at night, I thought of the window at home.',
    },
  },
  {
    comment_id: '9003',
    i18n: {
      ja: '二段落目がゆっくりで、本当のことみたいだ。',
      ko: '두 번째 문단이 느려서, 진짜처럼 느껴진다.',
      en: 'The second paragraph moves slowly, like something real.',
    },
  },
]

export const commentCounts = {
  '101': 3,
  '102': 0,
  '103': 2,
  '104': 5,
  '105': 0,
  '106': 1,
  '107': 0,
  '108': 0,
  '109': 0,
  '110': 1,
}

export const likeRows = Array.from({ length: 12 }, (_, i) => ({
  id: i + 1,
  ip_hash: `seed-ip-${i + 1}`,
  visitor_hash: `seed-visitor-${i + 1}`,
}))

export const legacyQuotes = []

export const quoteI18nRows = []

export const postQuoteRows = []

