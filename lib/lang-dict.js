// 全站语言：界面文案表 + 动态文案规则
// 中文原文就是 key（页面上写的是什么，表里就是什么），英文/日文/韩文对 key 翻译。
// 动态的（数字、日期、名字）走 RULES 的正则。

// 按常用程度排：英语 > 中文 > 日语 > 韩语（页脚按钮就按这个顺序出）
export const LANGS = [
  { code: 'en', label: 'English' },
  { code: 'zh', label: '中文' },
  { code: 'ja', label: '日本語' },
  { code: 'ko', label: '한국어' },
]

// 站名、首页大字、页脚句子都不在这里：它们属于站点身份，放在 site.config.json，
// 由 app/layout.js 读出来传进组件。这里只放界面文案表与动态文案规则。

export const TEXT = {
  // 导航
  '文稿': { ja: '文章', ko: '글', en: 'Posts' },
  '一言': { ja: 'ひとこと', ko: '한마디', en: 'Lines' },
  '迭代': { ja: '更新', ko: '업데이트', en: 'Log' },
  '友链': { ja: 'リンク', ko: '링크', en: 'Links' },
  '留言': { ja: 'メッセージ', ko: '방명록', en: 'Guestbook' },
  '关于': { ja: 'この人', ko: '소개', en: 'About' },
  '主导航': { ja: 'メインナビ', ko: '주 메뉴', en: 'Main' },
  '页脚导航': { ja: 'フッターナビ', ko: '바닥글 메뉴', en: 'Footer' },
  '语言': { ja: '言語', ko: '언어', en: 'Language' },

  // 页面标题与导语
  '写下的都在这里。新的在上；想找哪一篇，搜一个词。': {
    ja: '書いたものはみなここに。新しいものが上。探すなら、言葉をひとつ。',
    ko: '쓴 글은 모두 여기에. 새것이 위에. 찾는다면 단어 하나.',
    en: 'Everything written is here, newest first. Looking for one? Search a word.',
  },
  '书里捡的句子放在前面；稿子里捡的几句，缀在后面。': {
    ja: '本から拾った句を前に。原稿から拾った幾つかを、後ろに。',
    ko: '책에서 줍은 문장은 앞에, 원고에서 줍은 몇 문장은 뒤에.',
    en: 'Sentences found in books come first; a few picked from my drafts follow.',
  },
  '只记大事件。一行一句，写给自己看。': {
    ja: '大きな出来事だけを記す。一行ずつ、自分のために。',
    ko: '큰일만 적는다. 한 줄씩, 나를 위해.',
    en: 'Only the big changes. One line each, written for myself.',
  },
  '互相看着的站。转一圈看看，想换就往下填一份。': {
    ja: '互いを見ているサイト。ひと巡りして、交換したければ下の用紙に。',
    ko: '서로를 보는 사이트들. 한 바퀴 둘러보고, 바꾸고 싶으면 아래에 적어.',
    en: 'Sites that keep an eye on each other. Look around; fill the form below to trade.',
  },
  '还没有朋友。想换的话，往下填一份。': {
    ja: 'まだ友達がいない。交換したければ、下の用紙に。',
    ko: '아직 친구가 없다. 바꾸고 싶으면 아래에 적어.',
    en: 'No friends yet. Want to trade? Fill in the form below.',
  },
  '不用注册，写一句就走。邮箱只用来认人，不会公开。': {
    ja: '登録はいらない。一言書いて帰れる。メールは本人確認だけ、公開しない。',
    ko: '가입 없이 한마디 남기고 가세요. 이메일은 사람 확인용, 공개하지 않습니다.',
    en: 'No sign-up. Leave a line and go. The email is only for knowing who you are.',
  },
  '夜里写的，都放这儿。': {
    ja: '夜に書いたものは、みなここに。',
    ko: '밤에 쓴 것은 모두 여기에.',
    en: 'What I write at night lives here.',
  },

  // 首页（大标题那两句是排版作品，字号按「8 字铺满一行」反算的，不翻译）
  '最近写的': { ja: '最近書いたもの', ko: '최근에 쓴 글', en: 'Recently written' },
  '最近：': { ja: '最近：', ko: '최근: ', en: 'Latest: ' },
  '写得慢，一篇是一篇。': { ja: '遅い。一本ずつ。', ko: '느리게, 한 편씩.', en: 'Slowly, one piece at a time.' },
  '的写作存档。': { ja: 'の記録。', ko: '의 기록.', en: "'s writing archive. " },
  '出自 ': { ja: '出典 ', ko: '출처 ', en: 'From ' },
  '出自': { ja: '出典', ko: '출처', en: 'From' },
  '还没有写。': { ja: 'まだ何も書いていない。', ko: '아직 쓴 것이 없다.', en: 'Nothing written yet.' },
  '全部文稿': { ja: '文章をすべて読む', ko: '모든 글', en: 'All posts' },
  '← 全部文稿': { ja: '← 文章をすべて読む', ko: '← 모든 글', en: '← All posts' },
  '最近': { ja: '最近', ko: '최근', en: 'Latest' },
  '关于我': { ja: '私について', ko: '나에 대하여', en: 'About me' },
  '统计说明': { ja: '計測について', ko: '통계 안내', en: 'Analytics' },
  '这里只记页面，不记人。': {
    ja: 'ここではページだけを数え、人を数えない。',
    ko: '여기서는 페이지만 세고, 사람은 세지 않는다.',
    en: 'Only pages are counted here, not people.',
  },
  '更早': { ja: 'それ以前', ko: '그 이전', en: 'Earlier' },
  '多读两句': { ja: 'もう少し読む', ko: '조금 더 읽기', en: 'Read a little more' },

  // 文稿页
  '写过的夜': { ja: '書いた夜', ko: '쓴 밤', en: 'Nights written' },
  '文稿导航': { ja: '文章ナビ', ko: '글 메뉴', en: 'Posts' },
  '翻页': { ja: 'ページ送り', ko: '페이지', en: 'Pagination' },
  '随笔': { ja: '随筆', ko: '수필', en: 'Essays' },
  '散文': { ja: '随筆', ko: '수필', en: 'Essays' },
  '建站': { ja: 'サイト制作', ko: '사이트 제작', en: 'Site' },
  '技术': { ja: '技術', ko: '기술', en: 'Tech' },
  '最新写过': { ja: '新しい順', ko: '최신순', en: 'Newest' },
  '最早写过': { ja: '古い順', ko: '오래된순', en: 'Oldest' },
  '全部': { ja: 'すべて', ko: '전체', en: 'All' },
  '按标签': { ja: 'タグ', ko: '태그', en: 'By tag' },
  '排序': { ja: '並び順', ko: '정렬', en: 'Sort' },
  '搜标题、摘要或关键词': { ja: 'タイトル・要約・キーワードで探す', ko: '제목, 요약, 키워드로 찾기', en: 'Search titles, summaries, keywords' },
  '搜索文稿': { ja: '文章を検索', ko: '글 검색', en: 'Search posts' },
  '没有匹配的文字。换个关键词，或者点「全部」。': {
    ja: '合うものがありません。キーワードを変えるか、「すべて」を。',
    ko: '일치하는 글이 없습니다. 키워드를 바꾸거나 «전체»를 누르세요.',
    en: 'Nothing matches. Try another keyword, or tap “All”.',
  },
  '还没有字。': { ja: 'まだ何もない。', ko: '아직 없음.', en: 'Nothing yet.' },

  // 单篇
  '摘要': { ja: '要約', ko: '요약', en: 'Summary' },
  '摘要 · AI': { ja: '要約 · AI', ko: '요약 · AI', en: 'Summary · AI' },
  '分享': { ja: '共有', ko: '공유', en: 'Share' },
  '已复制链接': { ja: 'リンクをコピーした', ko: '링크를 복사했다', en: 'Link copied' },
  '复制失败': { ja: 'コピーできず', ko: '복사 실패', en: 'Copy failed' },
  '回首页': { ja: 'ホームへ', ko: '홈으로', en: 'Home' },
  '← 回首页': { ja: '← ホームへ', ko: '← 홈으로', en: '← Home' },
  '上一篇与下一篇': { ja: '前後の記事', ko: '이전글 · 다음글', en: 'Adjacent posts' },
  '更新的一篇': { ja: '新しいほう', ko: '더 새로운 글', en: 'Newer' },
  '更早的一篇': { ja: '古いほう', ko: '더 오래된 글', en: 'Older' },
  '更早的一篇 ·': { ja: '古いほう ·', ko: '더 오래된 글 ·', en: 'Older ·' },
  '更新的一篇 ·': { ja: '新しいほう ·', ko: '더 새로운 글 ·', en: 'Newer ·' },
  '阅读进度与目录': { ja: '読書の進み具合と目次', ko: '읽기 진행과 목차', en: 'Progress and contents' },
  '阅读进度': { ja: '読書の進み具合', ko: '읽기 진행', en: 'Progress' },
  '阅读进度，点一下回到顶部': {
    ja: '読書の進み具合、押すと上へ',
    ko: '읽기 진행, 누르면 맨 위로',
    en: 'Reading progress; tap to go back to top',
  },
  '回到顶部': { ja: '上へ戻る', ko: '맨 위로', en: 'Back to top' },
  '机器整理': { ja: '機械が整理', ko: '기계가 정리', en: 'Machine-made' },
  '还没有人说话。第一句留给你。': {
    ja: 'まだ誰も話していない。最初のひとことを、あなたに。',
    ko: '아직 아무도 말하지 않았다. 첫 문장은 당신에게.',
    en: 'No one has spoken yet. The first line is yours.',
  },
  '写一句': { ja: 'ひとこと書く', ko: '한마디 쓰기', en: 'Leave a line' },
  '作者': { ja: '書き手', ko: '글쓴이', en: 'Author' },
  '称呼': { ja: '名前', ko: '이름', en: 'Name' },
  '邮箱': { ja: 'メール', ko: '이메일', en: 'Email' },
  '邮箱（必填，不会公开）': {
    ja: 'メール（必須・公開しない）',
    ko: '이메일(필수, 공개 안 함)',
    en: 'Email (required, not published)',
  },
  '留言内容': { ja: 'メッセージ内容', ko: '메시지 내용', en: 'Message' },
  '想说的话…（最多 500 字）': { ja: '言いたいこと…（500 字まで）', ko: '하고 싶은 말… (500자까지)', en: 'What you want to say… (500 max)' },
  '送出': { ja: '送る', ko: '보내기', en: 'Send' },
  '送…': { ja: '送信中…', ko: '보내는 중…', en: 'Sending…' },
  '正在读…': { ja: '読み込み中…', ko: '읽는 중…', en: 'Loading…' },

  // 页脚
  '写于深夜，存成文件。': { ja: '深夜に書いて、ファイルに残す。', ko: '깊은 밤에 쓰고, 파일로 남긴다.', en: 'Written late at night, kept in a file.' },
  'RSS 订阅': { ja: 'RSS 購読', ko: 'RSS 구독', en: 'RSS' },
  '关于这个人': { ja: 'この人について', ko: '이 사람', en: 'The person' },
  '后台': { ja: '管理', ko: '관리자', en: 'Admin' },
  '站是自己写的。': { ja: 'サイトは自分で書いた。', ko: '사이트는 직접 만들었다.', en: 'The site is hand-written.' },
  '文章存在自己的服务器上。': { ja: '記事は自分のサーバーにある。', ko: '글은 내 서버에 있다.', en: 'The posts live on my own server.' },
  '没有统计，也没有广告。': { ja: '計測も広告もない。', ko: '통계도 광고도 없다.', en: 'No analytics, no ads.' },
  '喜欢本站': { ja: 'ここが好き', ko: '좋아요', en: 'Like this site' },
  '喜欢过了': { ja: '好き、と言った', ko: '좋아함', en: 'Liked' },
  '已经喜欢过了': { ja: 'もう言った', ko: '이미 눌렀음', en: 'Already liked' },

  // 其它
  '跳到正文': { ja: '本文へ', ko: '본문으로', en: 'Skip to content' },
  '这一页不在。': { ja: 'このページはない。', ko: '이 페이지는 없다.', en: 'This page is not here.' },
  '可能是文章被我删了，也可能链接写错了。回首页再看看。': {
    ja: '記事を消したか、リンクが違うか。ホームからもう一度どうぞ。',
    ko: '글을 지웠거나 링크가 틀렸을 것이다. 홈에서 다시 보자.',
    en: 'I may have deleted the post, or the link is wrong. Try the home page.',
  },
  '找不到这一页': { ja: 'ページがない', ko: '페이지 없음', en: 'Page not found' },
  '这里': { ja: 'ここ', ko: '여기', en: 'Here' },
  '申请友链': { ja: 'リンク申請', ko: '링크 신청', en: 'Trade links' },
  '说过的话': { ja: '言われたこと', ko: '남긴 말', en: 'What was said' },
  '还没有人写字。第一句留给你。': {
    ja: 'まだ誰も書いていない。最初のひとことを、あなたに。',
    ko: '아직 아무도 쓰지 않았다. 첫 문장은 당신에게.',
    en: 'No one has written yet. The first line is yours.',
  },
  '书里的': { ja: '本から', ko: '책에서', en: 'From books' },
  '稿子里捡的几句': { ja: '原稿から拾った幾句', ko: '원고에서 줍은 몇 문장', en: 'A few picked from drafts' },
  '从每篇的收尾里捡的': { ja: '各記事の結びから拾った', ko: '각 글의 끝에서 줍은 것', en: 'Picked from the ends of each post' },
  '还没有句子。': { ja: 'まだ句がない。', ko: '아직 문장이 없다.', en: 'No lines yet.' },

  // 关于页
  '联系': { ja: '連絡先', ko: '연락처', en: 'Contact' },
  '头像': { ja: 'アイコン', ko: '아바타', en: 'Avatar' },
  '谁在写': { ja: '書いている人', ko: '쓰는 사람', en: 'Written by' },
  '写了多少': { ja: 'どれだけ書いたか', ko: '얼마나 썼나', en: 'How much' },
  '怎么搭的': { ja: 'どう組んだか', ko: '어떻게 만들었나', en: 'How it is built' },
  '没装的': { ja: '入れていないもの', ko: '넣지 않은 것', en: 'Not installed' },
  'Next.js + Mix Space，自己的服务器。': { ja: 'Next.js + Mix Space、自分のサーバー。', ko: 'Next.js + Mix Space, 내 서버.', en: 'Next.js + Mix Space, on my own server.' },
  '统计代码、广告、推荐算法': { ja: '計測コード、広告、推薦アルゴリズム', ko: '통계 코드, 광고, 추천 알고리즘', en: 'Analytics, ads, recommendation algorithms' },
  '白天上班，晚上写这里。写得慢。': { ja: '昼は仕事、夜はここに書く。遅い。', ko: '낮엔 일하고 밤엔 여기에 쓴다. 느리다.', en: 'Work by day, write here at night. Slowly.' },
  '想说话，就在文章下面留一句。不想署名，去留言板，不用注册。': {
    ja: '何か言いたければ、記事の下にひとこと。名乗りたくなければ、掲示板へ。登録はいらない。',
    ko: '할 말이 있으면 글 아래에 한마디. 이름 없이 남기려면 방명록으로. 가입은 필요 없다.',
    en: 'If you want to say something, leave a line under a post. Or the guestbook, no sign-up.',
  },
  '回首页再看看': { ja: 'ホームからもう一度', ko: '홈에서 다시', en: 'Back to home' },
  '跳到正文': { ja: '本文へ', ko: '본문으로', en: 'Skip to content' },

  // 留言 / 评论的小提示
  '留上了。': { ja: '残した。', ko: '남겼다.', en: 'Saved.' },

  // 友链表单
  站点名称: { ja: 'サイト名', ko: '사이트 이름', en: 'Site name' },
  站点地址: { ja: 'サイトのURL', ko: '사이트 주소', en: 'Site URL' },
  站描述: { ja: 'サイトの説明', ko: '사이트 설명', en: 'Description' },
  头像地址: { ja: 'アイコンのURL', ko: '아바타 주소', en: 'Avatar URL' },
  'RSS 地址': { ja: 'RSS のURL', ko: 'RSS 주소', en: 'RSS URL' },
  你的站点: { ja: 'あなたのサイト', ko: '당신의 사이트', en: 'Your site' },
  '简介会出现在这里。': { ja: '説明がここに出る。', ko: '설명이 여기에 나온다.', en: 'The description shows here.' },
  '填完点「送出」，会直接递到后台。通过了才挂上来。': {
    ja: '書き終えたら「送る」を押す。そのまま受け付けて、通ったらここに並ぶ。',
    ko: '다 쓰고 «보내기»를 누르면 바로 접수된다. 통과해야 여기에 걸린다.',
    en: 'Press Send when done — it goes straight to the desk. It shows up here once approved.',
  },
  重置: { ja: 'やり直す', ko: '초기화', en: 'Reset' },
  复制内容: { ja: '内容をコピー', ko: '내용 복사', en: 'Copy' },
  复制好了: { ja: 'コピーした', ko: '복사됨', en: 'Copied' },
  发送: { ja: '送る', ko: '보내기', en: 'Send' },
  叫什么: { ja: '名前は', ko: '이름', en: 'Name' },
  '一句话，别太长': { ja: 'ひとことで、短く', ko: '한 문장, 짧게', en: 'One line, keep it short' },
  '选填，直链': { ja: '任意・直リンク', ko: '선택, 직링크', en: 'Optional, direct link' },
  选填: { ja: '任意', ko: '선택', en: 'Optional' },

  // 递申请之后的回执（v88）
  '递上了。通过了才有这一颗。': {
    ja: '受け付けた。通ってから、この星になる。',
    ko: '접수됐다. 통과해야 이 별이 된다.',
    en: 'Handed in. The star appears once it is approved.',
  },
  '这一份已经递过了。': {
    ja: 'これはもう受け付けている。',
    ko: '이미 접수된 신청이다.',
    en: 'This one has already been sent.',
  },
  '只收一个站，不收里面的某一页。': {
    ja: '受け付けるのはサイトそのもの。中のページは受けない。',
    ko: '사이트만 받는다. 그 안의 페이지는 받지 않는다.',
    en: 'Only a whole site — not a page inside one.',
  },
  '这会儿不收。': { ja: 'いまは受け付けていない。', ko: '지금은 받지 않는다.', en: 'Not taking applications right now.' },
  '网址没带 http。': { ja: 'URL に http が付いていない。', ko: '주소에 http가 빠졌다.', en: 'The URL has no http.' },
  '刚递过一份，歇一会儿再来。': {
    ja: 'さっき受け付けた。少し待ってからまたどうぞ。',
    ko: '방금 접수했다. 잠시 뒤에 다시.',
    en: 'Just took one from here — try again in a bit.',
  },
  '还差一句。': { ja: 'あとひとつ足りない。', ko: '한 가지가 빠졌다.', en: 'Something is still missing.' },
  '没送出去。': { ja: '送れなかった。', ko: '보내지 못했다.', en: 'It did not go through.' },

  // 友链页：换链规则、自己的那句、朋友们的说明（v50 补）
  '先把本站加进你的友链，再来申请。': {
    ja: 'まず当サイトをあなたのリンク集に入れてから、申し込んでください。',
    ko: '먼저 이 사이트를 당신의 링크 목록에 넣고 나서 신청하세요.',
    en: 'Add this site to your links first, then apply.',
  },
  '只换写字的站：有自己写的东西、能打开、不挂满广告。': {
    ja: '交換するのは書くサイトだけ。自分の書いたものがあり、開けて、広告だらけでないこと。',
    ko: '바꾸는 건 글 쓰는 사이트만. 직접 쓴 글이 있고, 열리고, 광고로 가득하지 않은 곳.',
    en: 'Only sites that write: your own words, opens fine, not wallpapered with ads.',
  },
  '站挂了超过三个月会被拿掉，先说一声。': {
    ja: 'サイトが三か月以上落ちていたら外します。先に一言どうぞ。',
    ko: '사이트가 석 달 넘게 죽어 있으면 내립니다. 미리 한마디 주세요.',
    en: 'Down for more than three months and it gets removed — tell me first.',
  },
  '夜里的写作存档。散文，偶尔写写这个站。': {
    ja: '夜の写作アーカイブ。随筆と、たまにこのサイトのこと。',
    ko: '밤의 글 보관소. 산문, 가끔 이 사이트 이야기.',
    en: 'A night archive of writing: essays, and now and then notes on this site.',
  },
  '一个写字的站，纸感很重。': {
    ja: '書くためのサイト。紙の手ざわりが濃い。',
    ko: '글 쓰는 사이트. 종이 느낌이 짙다.',
    en: 'A site for writing, heavy with paper.',
  },
  '每周五的那一篇。': { ja: '毎週金曜のあの一本。', ko: '매주 금요일의 그 한 편.', en: 'The Friday piece.' },
  '把一件事讲到根上。': { ja: 'ひとつのことを根まで語る。', ko: '한 가지를 뿌리까지 파고든다.', en: 'Takes one thing down to the root.' },
  '工具与笔记。': { ja: '道具とノート。', ko: '도구와 노트.', en: 'Tools and notes.' },
  '写长文的人。': { ja: '長く書く人。', ko: '길게 쓰는 사람.', en: 'Writes long.' },
  '技术与写作之间。': { ja: '技術と書くことのあいだ。', ko: '기술과 글쓰기 사이.', en: 'Between tech and writing.' },

  // 关于页正文的那一段（整句拼好再翻译，数字走规则）
  '我总感觉自己生活在海上，受到威胁，却身处盛大幸福的中央。': {
    ja: '自分はいつも海の上に生きている気がする。脅かされながら、盛大な幸福の真ん中にいる。',
    ko: '나는 늘 바다 위에 사는 것 같다. 위협받으면서도, 성대한 행복의 한가운데에 있다.',
    en: 'I always feel I live on the sea — threatened, and in the middle of a great fortune.',
  },

  // 一言：书里的八句（原句 + 署名整句，页面渲染的就是这些字）
  '黑夜给了我黑色的眼睛，我却用它寻找光明。': {
    ja: '暗闇が私に黒い瞳を与えた、私はそれで光を探す。',
    ko: '어둠이 내게 검은 눈을 주었고, 나는 그것으로 빛을 찾는다.',
    en: 'The dark night gave me black eyes; I use them to look for light.',
  },
  '顾城 《一代人》': { ja: '顧城『一代人』', ko: '고성 《세대》', en: 'Gu Cheng, “A Generation”' },
  '凡是过往，皆为序章。': {
    ja: '過ぎ去ったものは、すべて序章。',
    ko: '지나간 것은 모두 서장이다.',
    en: 'What is past is prologue.',
  },
  '莎士比亚 《暴风雨》': { ja: 'シェイクスピア『あらし』', ko: '셰익스피어 《템페스트》', en: 'Shakespeare, The Tempest' },
  '万物皆有裂痕，那是光照进来的地方。': {
    ja: 'すべてにひびがある。そこから光が入る。',
    ko: '모든 것에는 균열이 있고, 그리로 빛이 들어온다.',
    en: 'There is a crack in everything — that is how the light gets in.',
  },
  '莱昂纳德·科恩 《Anthem》': { ja: 'レナード・コーエン『Anthem』', ko: '레너드 코언 《Anthem》', en: 'Leonard Cohen, “Anthem”' },
  '我知道这世界我无处容身，只是，你凭什么审判我的灵魂。': {
    ja: 'この世界に私の居場所がないのは分かっている。ただ、何の権利があって私の魂を裁くのか。',
    ko: '이 세계에 내 자리가 없다는 건 안다. 다만, 무슨 자격으로 내 영혼을 심판하는가.',
    en: 'I know I have no place in this world. But by what right do you judge my soul?',
  },
  '加缪 《局外人》': { ja: 'カミュ『異邦人』', ko: '카뮈 《이방인》', en: 'Camus, The Stranger' },
  '生活不可能像你想象得那么好，但也不会像你想象得那么糟。': {
    ja: '人生は君が思うほど良くはないが、思うほど悪くもない。',
    ko: '인생은 네가 생각하는 만큼 좋지도, 그만큼 나쁘지도 않다.',
    en: 'Life is never as good as you imagine, nor as bad.',
  },
  '莫泊桑 《一生》': { ja: 'モーパッサン『女の一生』', ko: '모파상 《여자의 일생》', en: 'Maupassant, A Life' },
  '愿你有充分的忍耐去担当，有充分单纯的心去信仰。': {
    ja: '担うのに足る忍耐を、信じるのに足る素直な心を。',
    ko: '감당할 만큼의 인내를, 믿을 만큼 순수한 마음을.',
    en: 'May you have patience enough to bear it, and a heart simple enough to believe.',
  },
  '里尔克 《给青年诗人的信》': {
    ja: 'リルケ『若き詩人への手紙』',
    ko: '릴케 《젊은 시인에게 보내는 편지》',
    en: 'Rilke, Letters to a Young Poet',
  },
  '人生如逆旅，我亦是行人。': {
    ja: '人生は逆旅のごとし、我もまた行人。',
    ko: '인생은 나그네 길, 나 또한 길손.',
    en: 'Life is an inn on the road; I too am a traveler.',
  },
  '苏轼 《临江仙》': { ja: '蘇軾『臨江仙』', ko: '소식 《임강선》', en: 'Su Shi, “Linjiang Xian”' },
  '我来到这世上，为了看太阳。': {
    ja: '私はこの世に来た、太陽を見るために。',
    ko: '나는 이 세상에 왔다, 태양을 보기 위해.',
    en: 'I came into this world to see the sun.',
  },
  '巴尔蒙特 《我来到这世上为了看太阳》': {
    ja: 'バリモント『太陽を見るために私はこの世に来た』',
    ko: '발몬트 《나는 태양을 보기 위해 이 세상에 왔다》',
    en: 'Balmont, “I Came Into This World to See the Sun”',
  },
  '活在这珍贵的人间，太阳强烈，水波温柔。': {
    ja: 'この尊い人の世に生きて、太陽は強く、水はやさしい。',
    ko: '이 귀한 세상에 살아, 태양은 강렬하고 물결은 부드럽다.',
    en: 'Alive in this precious world, where the sun is fierce and the water soft.',
  },
  '海子 《活在珍贵的人间》': {
    ja: '海子『尊い人の世に生きて』',
    ko: '하이즈 《귀한 이 세상에 살아》',
    en: 'Haizi, “Living in This Precious World”',
  },
  // 一言：2026-11-05 用户换的三句（王小波 / 马尔克斯 / 巴尔扎克），顾城那句撤下
  '我把我整个的灵魂都给你，连同它的怪癖，耍小脾气，忽明忽暗，一千八百种坏毛病。它真讨厌，只有一点好，爱你。': {
    ja: '私の魂のすべてをあなたにあげる。その癖も、すねるところも、明るくなったり暗くなったりするところも、千八百種の悪い癖も。本当に嫌なやつだけど、いいところが一つだけある。あなたを愛している。',
    ko: '내 영혼 전부를 그대에게 준다. 그 변덕도, 토라지는 것도, 밝았다 어두워지는 것도, 천팔백 가지 나쁜 버릇도. 정말 미운 녀석이지만 좋은 점이 하나 있다. 그대를 사랑한다.',
    en: 'I give you my whole soul, with its quirks, its sulks, its flickering light and dark, its eighteen hundred bad habits. It is a truly detestable thing, with only one good point: it loves you.',
  },
  '王小波 《爱你就像爱生命》': {
    ja: '王小波『あなたを愛することは、命を愛すること』',
    ko: '왕샤오보 《그대를 사랑하는 것은 생명을 사랑하는 것》',
    en: 'Wang Xiaobo, “Love You as I Love Life”',
  },
  '马孔多在下雨。': {
    ja: 'マコンドには雨が降っている。',
    ko: '마콘도에는 비가 내린다.',
    en: 'It is raining in Macondo.',
  },
  '马尔克斯 《百年孤独》': {
    ja: 'ガブリエル・ガルシア・マルケス『百年の孤独』',
    ko: '가브리엘 가르시아 마르케스 《백년의 고독》',
    en: 'Gabriel García Márquez, “One Hundred Years of Solitude”',
  },
  '我将摧毁一切障碍。': {
    ja: '私はあらゆる障害を打ち砕く。',
    ko: '나는 모든 장애물을 부순다.',
    en: 'I will break every obstacle.',
  },
  '巴尔扎克': { ja: 'バルザック', ko: '발자크', en: 'Balzac' },
  // 一言：「书里的」超过一批、开始轮换时挂在标题旁边的那句（v93）
  '每次打开换一批。': { ja: '開くたびに入れ替わる。', ko: '열 때마다 바뀐다.', en: 'A different handful each visit.' },
}

// 带数字/日期的动态文案
const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** 把句子里的「5月10日」按语言换掉（写作线那句、日志日期用） */
const dayInText = (s, lang) =>
  String(s)
    // 带年份的（写作线跨年那句）：2025年12月30日 → Dec 30, 2025 / 2025년 12월 30일
    .replace(/(\d{4})年(\d{1,2})月(\d{1,2})日/g, (_, y, m, d) => {
      const month = Number(m)
      const day = Number(d)
      if (lang === 'en') return `${MONTHS_EN[month - 1] || month} ${day}, ${y}`
      if (lang === 'ko') return `${y}년 ${month}월 ${day}일`
      return `${y}年${month}月${day}日`
    })
    .replace(/(\d{1,2})月(\d{1,2})日/g, (_, m, d) => {
      if (lang === 'en') return `${MONTHS_EN[Number(m) - 1] || m} ${Number(d)}`
      if (lang === 'ko') return `${Number(m)}월 ${Number(d)}일`
      return `${Number(m)}月${Number(d)}日`
    })

export const RULES = [
  // 月份刻度（写作线）
  {
    re: /^(\d{1,2})月$/,
    ja: (m) => `${m[1]}月`,
    ko: (m) => `${m[1]}월`,
    en: (m) => MONTHS_EN[Number(m[1]) - 1] || m[1],
  },
  // 日期：10月31日 / 10月31日 23:00（带前导逗号的也给）
  {
    re: /^，(\d{1,2})月(\d{1,2})日 (\d{1,2}:\d{2})$/,
    ja: (m) => `、${m[1]}月${m[2]}日 ${m[3]}`,
    ko: (m) => `, ${m[1]}월 ${m[2]}일 ${m[3]}`,
    en: (m) => `, ${MONTHS_EN[Number(m[1]) - 1]} ${m[2]}, ${m[3]}`,
  },
  {
    re: /^(\d{1,2})月(\d{1,2})日 (\d{1,2}:\d{2})$/,
    ja: (m) => `${m[1]}月${m[2]}日 ${m[3]}`,
    ko: (m) => `${m[1]}월 ${m[2]}일 ${m[3]}`,
    en: (m) => `${MONTHS_EN[Number(m[1]) - 1]} ${m[2]}, ${m[3]}`,
  },
  {
    re: /^(\d{1,2})月(\d{1,2})日$/,
    ja: (m) => `${m[1]}月${m[2]}日`,
    ko: (m) => `${m[1]}월 ${m[2]}일`,
    en: (m) => `${MONTHS_EN[Number(m[1]) - 1]} ${m[2]}`,
  },
  {
    re: /^(\d{1,2})月(\d{1,2})日 (上午|下午)$/,
    ja: (m) => `${m[1]}月${m[2]}日 ${m[3] === '上午' ? '午前' : '午後'}`,
    ko: (m) => `${m[1]}월 ${m[2]}일 ${m[3] === '上午' ? '오전' : '오후'}`,
    en: (m) => `${MONTHS_EN[Number(m[1]) - 1]} ${m[2]}, ${m[3] === '上午' ? 'morning' : 'afternoon'}`,
  },
  // 写作线的那句话
  {
    re: /^从 (.+) 写到 (.+)，(\d+) 篇。$/,
    ja: (m) => `${dayInText(m[1], 'ja')} から ${dayInText(m[2], 'ja')} まで、${m[3]} 篇。`,
    ko: (m) => `${dayInText(m[1], 'ko')}부터 ${dayInText(m[2], 'ko')}까지, ${m[3]}편.`,
    en: (m) => `From ${dayInText(m[1], 'en')} to ${dayInText(m[2], 'en')}, ${m[3]} posts.`,
  },
  {
    re: /^写在 (.+)，(\d+) 篇。$/,
    ja: (m) => `${dayInText(m[1], 'ja')} に、${m[2]} 篇。`,
    ko: (m) => `${dayInText(m[1], 'ko')}에, ${m[2]}편.`,
    en: (m) => `Written on ${dayInText(m[1], 'en')}, ${m[2]} posts.`,
  },
  {
    re: /^约 (\d+) 分钟$/,
    ja: (m) => `約 ${m[1]} 分`,
    ko: (m) => `약 ${m[1]}분`,
    en: (m) => `~${m[1]} min`,
  },
  {
    re: /^(\d+) 条留言$/,
    ja: (m) => `コメント ${m[1]} 件`,
    ko: (m) => `댓글 ${m[1]}개`,
    en: (m) => `${m[1]} comments`,
  },
  {
    re: /^(\d+) 条$/,
    ja: (m) => `${m[1]} 件`,
    ko: (m) => `${m[1]}개`,
    en: (m) => `${m[1]}`,
  },
  {
    re: /^全部 (\d*) 篇$/,
    ja: (m) => `全 ${m[1]} 篇`,
    ko: (m) => `전체 ${m[1]}편`,
    en: (m) => `All ${m[1]}`,
  },
  {
    re: /^(\d+) 篇 · ([\d,]+) 字$/,
    ja: (m) => `${m[1]} 篇 · ${m[2]} 字`,
    ko: (m) => `${m[1]}편 · ${m[2]}자`,
    en: (m) => `${m[1]} posts · ${m[2]} chars`,
  },
  {
    re: /^(\d+) 颗$/,
    ja: (m) => `${m[1]} 個`,
    ko: (m) => `${m[1]}개`,
    en: (m) => `${m[1]}`,
  },
  {
    re: /^最近：(.+)$/,
    ja: (m) => `最近：${m[1]}`,
    ko: (m) => `최근: ${m[1]}`,
    en: (m) => `Latest: ${m[1]}`,
  },
  {
    re: /^出自 (.+)$/,
    ja: (m) => `出典 ${m[1]}`,
    ko: (m) => `출처 ${m[1]}`,
    en: (m) => `From ${m[1]}`,
  },
  {
    re: /^这个站没有统计代码，也不挂广告。文章存在自己的服务器上。到目前一共 ([\d,]+) 篇、([\d,]+) 字。$/,
    ja: (m) => `このサイトには計測コードも広告もない。記事は自分のサーバーにある。いまのところ ${m[1]} 篇、${m[2]} 字。`,
    ko: (m) => `이 사이트에는 통계 코드도 광고도 없다. 글은 내 서버에 있다. 지금까지 ${m[1]}편, ${m[2]}자.`,
    en: (m) => `No analytics, no ads. The posts live on my own server — ${m[1]} of them, ${m[2]} characters so far.`,
  },
  {
    re: /^到目前一共 ([\d,]+) 篇、([\d,]+) 字。$/,
    ja: (m) => `これまでに ${m[1]} 篇、${m[2]} 字。`,
    ko: (m) => `지금까지 ${m[1]}편, ${m[2]}자.`,
    en: (m) => `${m[1]} posts, ${m[2]} characters so far.`,
  },
  {
    re: /^© (\d{4}) (.+)$/,
    ja: (m) => `© ${m[1]} ${m[2]}`,
    ko: (m) => `© ${m[1]} ${m[2]}`,
    en: (m) => `© ${m[1]} ${m[2]}`,
  },
  {
    re: /^([\d,]+) 篇$/,
    ja: (m) => `${m[1]} 篇`,
    ko: (m) => `${m[1]}편`,
    en: (m) => `${m[1]} posts`,
  },
]

// 页脚「喜欢本站」那颗心后面的数（v71/v72）：数字每次按完都变，不走整句查表，由组件自己认语言。
// 页面上只显示数字；整句（含 0）给 aria-label / title 用。
export function likeCountText(n, lang) {
  const num = Number(n) || 0
  if (lang === 'en') {
    return num === 0 ? 'No one liked this yet' : num === 1 ? '1 person liked this' : `${num} people liked this`
  }
  if (lang === 'ja') return num === 0 ? 'まだ誰も好きと言っていない' : `${num}人が好きと言った`
  if (lang === 'ko') return num === 0 ? '아직 아무도 좋아하지 않았다' : `${num}명이 좋아함`
  return num === 0 ? '还没有人喜欢过' : `${num} 个人喜欢过`
}
