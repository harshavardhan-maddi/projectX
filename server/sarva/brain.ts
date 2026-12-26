import { query, queryOne, type Row } from '../db.js';
import type { AuthUser } from '../auth.js';
import {
  searchInnovations,
  getInnovation,
  searchInnovators,
  getInnovator,
  categoriesAndColleges,
  platformStats,
  findUsers,
  findInnovations,
  planChange,
  ToolError,
  type PlannedChange,
} from './data.js';

/**
 * Sarva without an AI model: it recognises common questions and commands with
 * simple rules and answers straight from the database. Nothing here costs money.
 */

export interface SarvaAnswer {
  reply: string;
  /** Buttons that send a ready-made message (e.g. "which Ravi did you mean?") */
  choices?: { label: string; message: string }[];
  /** An admin change, waiting for Confirm */
  plan?: PlannedChange;
}

type Card = Awaited<ReturnType<typeof searchInnovations>>['innovations'][number];

// ---- Words -------------------------------------------------------------------------

const STOP = new Set(
  `a an the and or of on in at to for from with by about into me my i we our you your it its is are was were be been
   can could would should will please kindly show find list give get see tell want need search look looking any some all
   what which who whom whose where when how why do does did there here that this these those than then just also more most
   innovation innovations project projects idea ideas related based built made make using use uses used build created create
   new latest recent newest top best popular trending starred liked loved famous good great cool interesting
   sarva hi hello hey namaste thanks thank`.split(/\s+/),
);

const words = (t: string) => t.toLowerCase().match(/[a-z0-9+#.]+/g) ?? [];
const has = (t: string, re: RegExp) => re.test(t.toLowerCase());
const firstName = (u: AuthUser) => u.name.split(' ')[0];

// ---- Formatting --------------------------------------------------------------------

const innovationLine = (p: Card) =>
  `- [${p.title}](${p.link}) by [${p.publisher.name}](/profile/${p.publisher.id}) · ${p.category} · ★ ${p.stars}${
    p.team.length > 1 ? ` · team of ${p.team.length}` : ''
  }`;

const innovationList = (list: Card[]) => list.map(innovationLine).join('\n');

// ---- Matching categories, colleges, departments --------------------------------------

const GENERIC = new Set(['college', 'institute', 'engineering', 'technology', 'university', 'school', 'science', 'sciences', 'and', 'of', 'the', 'for']);

async function vocabulary() {
  const { categories, colleges } = await categoriesAndColleges();
  return { categories, colleges };
}

/** A category named in the text: by full name, its short form in brackets (IoT), or its first word */
function matchCategory(text: string, categories: string[]): { name: string; used: string[] } | null {
  const low = ` ${text.toLowerCase()} `;
  for (const c of categories) {
    const full = c.toLowerCase();
    const short = c.match(/\(([^)]+)\)/)?.[1]?.toLowerCase();
    const first = full.split(/\s+/)[0];
    for (const alias of [full, short, first.length >= 4 ? first : undefined]) {
      if (alias && new RegExp(`[^a-z0-9]${alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^a-z0-9]`).test(low)) {
        return { name: c, used: words(alias) };
      }
    }
  }
  return null;
}

/** A college named in the text: its full name or a distinctive word (e.g. "JNTU") */
function matchCollege(text: string, colleges: { name: string }[]): { name: string; used: string[] } | null {
  const tokens = new Set(words(text));
  for (const c of colleges) {
    if (text.toLowerCase().includes(c.name.toLowerCase())) return { name: c.name, used: words(c.name) };
  }
  for (const c of colleges) {
    const key = words(c.name).find((w) => w.length >= 3 && !GENERIC.has(w) && tokens.has(w));
    if (key) return { name: c.name, used: [key] };
  }
  return null;
}

async function myCollegeAndDepartment(user: AuthUser) {
  const row = await queryOne<Row>('SELECT college, department FROM users WHERE id = ?', [user.id]);
  return { college: (row?.college as string) || '', department: (row?.department as string) || '' };
}

// ---- Innovators --------------------------------------------------------------------

const INNOVATOR_HELP = (u: AuthUser) => ({
  reply: `Hi ${firstName(u)}! Here's what you can ask me:
- **Find innovations:** "IoT innovations using Arduino", "software projects about health"
- **Top and new:** "most starred innovations", "latest innovations"
- **From a college:** "innovations from my college", "innovations from JNTU"
- **Innovators:** "innovators from my department", "find innovator Ravi"
- **Details:** "tell me about Smart Irrigation", "tell me about innovator Ravi"
- **New:** "innovations published today", "team innovations this week"
- **The site:** "what is ProjectX?", "how do I publish as a team?", "how are visitors counted?"
- **Numbers:** "how many innovations are there?"`,
  choices: [
    { label: 'Most starred innovations', message: 'most starred innovations' },
    { label: 'Latest innovations', message: 'latest innovations' },
    { label: 'From my college', message: 'innovations from my college' },
    { label: 'How do I publish?', message: 'how do I publish?' },
  ],
});

const PRIVATE = /\b(e-?mails?|mobile|phone\s*(no|num|number)s?|roll\s*(no|num|number)s?|passwords?|contact\s*(details|number|info)|address|chats?|messages?|private|personal|reports?|suspended|admin|logs?)\b/;

/** Questions about ProjectX itself, answered from what the site does (all public) */
const SITE_FAQ: [RegExp, string][] = [
  [/\b(what is|what's|about|tell me about|explain)\b.*\b(project ?x|this (site|website|platform|app))\b|^(project ?x|about)$/,
    '**ProjectX** is an innovations hub for college students: innovators publish what they build (software, hardware, IoT, AI and more), discover each other\'s work, star, comment, share, connect and chat. Colleges and departments can follow their students\' innovations. ProjectX is made by **Sakith Harvan Technologies**.'],
  [/\b(who|which company)\b.*\b(made|built|created|developed|owns?|runs?|behind)\b|\bsakith\b|\bharvan\b|\bowner of\b/,
    'ProjectX is made by **Sakith Harvan Technologies**.'],
  [/\b(is (it|project ?x)|cost|price|pay|charges?)\b.*\b(free|paid|cost|money|fees?)\b|\bfree\b.*\b(to use|account)\b/,
    'Yes, ProjectX is **free** for innovators: signing up, publishing, connecting and chatting cost nothing.'],
  [/\bwho can (join|sign|register|use|publish)\b|\bcan anyone (join|use)\b|\beligib|\bsign ?up\b|\bregister\b|\bcreate (an )?account\b|\bjoin\b/,
    'College students sign up as innovators at **[Create Account](/signup)** with their name, college, department, roll number, email, a **GitHub profile** (required) and LinkedIn (optional). Only colleges and departments added by the ProjectX admin can be chosen.'],
  [/\bteam\b/,
    'To publish as a team, open **[Publish](/publish)** and choose **Team** at the top, pick how many team mates (1 to 5), then add each one by their **email ID** or by **searching their name**. You lead the team. Each team mate gets a notification and the innovation shows in their profile\'s team credits.'],
  [/\bgithub\b/,
    'Every innovator needs a **GitHub profile** (it\'s on your public profile), and every innovation needs a **GitHub URL**. Add or change yours in **[Add GitHub](/add-github)** or **[My dashboard](/dashboard?tab=profile)**.'],
  [/\blinked ?in\b/,
    'LinkedIn is optional. Add it in **[Add GitHub](/add-github)** or **[My dashboard](/dashboard?tab=profile)**; it shows on your public profile.'],
  [/\b(visitors?|views?|visited|visit count)\b/,
    'Each innovation shows its **visitors**: every signed-in person is counted **once**, however many times they open it. The owner gets a "someone visited" notification on each new visitor (never who it was). Your own visits and your team mates\' don\'t count.'],
  [/\b(sign[- ]?in|log[- ]?in|login)\b.*\b(alert|notification|location|device)\b|\bsigned in successfully\b/,
    'Every time your account signs in, you get a **"Signed in successfully"** notification with the device, the time (IST) and the approximate city. If it wasn\'t you, change your password right away.'],
  [/\b(device|push|phone)\b.*\bnotifications?\b|\bnotifications?\b.*\b(phone|device|turn on|enable|off)\b/,
    'Turn on notifications for your phone or computer on the **[Notifications](/notifications)** page. You\'ll get stars, comments, requests, messages, visits and sign-in alerts even when ProjectX is closed.'],
  [/\b(forgot|reset|lost|change)\b.*\bpassword\b|\bpassword\b.*\b(forgot|reset|change)\b/,
    'Forgot your password? The **ProjectX admin** resets it: contact your college or the admin. To change it while signed in, use **[My dashboard](/dashboard?tab=settings)**.'],
  [/\bdelete\b.*\b(my )?account\b|\b(close|remove)\b.*\baccount\b/,
    'Delete your account in **[My dashboard → Privacy & Settings](/dashboard?tab=settings)**. Your profile, innovations, comments, chats and connections are erased with it.'],
  [/\b(delete|remove|unsend)\b.*\b(message|chat)s?\b/,
    'In **[Messages](/chat)**, tap your own message and choose **Delete for everyone**, or use the bin icon at the top to delete the whole chat for both of you.'],
  [/\b(who can (see|read)|see my|read my)\b.*\b(chats?|messages?)\b/,
    'Your chats are between you and the other innovator, and, for students\' safety, your college, your department and the ProjectX admin can read them. Every time a staff login opens a chat it is recorded.'],
  [/\bprivacy( policy)?\b|\bmy data\b|\bdata (you|do you) (collect|take)\b/,
    'The **[Privacy Policy](/privacy-policy)** lists what ProjectX collects and why. Choose whether your email, mobile and roll number show on your profile in **[My dashboard → Privacy & Settings](/dashboard?tab=settings)**. ProjectX never sells your data.'],
  [/\b(circle|connections?|feed)\b.*\b(what|how)\b|\bwhat is (my )?circle\b/,
    '**[My Circle](/circle)** is where your connections, requests, chats and your connections\' latest innovations are. Connect with innovators to grow it.'],
  [/\b(categor(y|ies))\b.*\b(what|which|choose)\b/,
    'Pick a category when you publish (like Software or Hardware). Ask me "list categories" to see them all.'],
  [/\b(college|department) (login|account)s?\b|\bcolleges?\b.*\b(see|view|follow)\b/,
    'Colleges and departments have their own logins, created by the ProjectX admin. They can follow their students\' innovations and chats, but they don\'t publish.'],
  [/\b(featured|trending)\b/,
    '**Featured** innovations are picked by the ProjectX admin. **Trending** ones are those with the most stars and visitors lately. Ask me "most starred innovations".'],
  [/\b(ads?|advertisements?)\b/,
    'The ads you see on ProjectX are added by the ProjectX admin. They are not based on your data.'],
  [/\b(contact|support|help ?desk|complain|report a (bug|problem))\b/,
    'For help, contact your college or **Sakith Harvan Technologies**, the makers of ProjectX. To report an innovation, use **Report** on its page.'],
];

/** Hi / hello and other small talk */
const GREETING = /^(hi+|hello+|hey+|helo|hai|hii+|namaste|namaskaram|vanakkam|yo|hola|good (morning|afternoon|evening|day))\b(\s+(there|sarva|again|buddy|bro|friend))?$/;

function smallTalk(low: string, w: string[], user: AuthUser): SarvaAnswer | null {
  if (GREETING.test(low)) {
    return {
      reply: `Hello ${user.name}! How can I help you today?`,
      choices: [
        { label: 'Latest innovations', message: 'latest innovations' },
        { label: 'Most starred', message: 'most starred innovations' },
        { label: 'What can you do?', message: 'what can you do?' },
      ],
    };
  }
  if (/\b(what('s| is) your name|your name|who are you|what are you|are you (a )?(bot|robot|ai|human))\b/.test(low)) {
    return { reply: "I'm Sarva! I'm the ProjectX assistant. Ask me about innovations, innovators or how ProjectX works." };
  }
  if (/\bhow are (you|u)\b|\bhow('s| is) it going\b|\bwhat'?s up\b|^sup$/.test(low)) {
    return { reply: `I'm doing great, thanks for asking, ${firstName(user)}! What would you like to explore today?` };
  }
  if (/^(bye|goodbye|good night|see you|see ya|tata|cya)\b/.test(low)) {
    return { reply: `Bye ${firstName(user)}! Keep building. See you soon on ProjectX.` };
  }
  if (/\b(who made|who built|who created|who developed) you\b/.test(low)) {
    return { reply: "I'm Sarva, built into ProjectX by **Sakith Harvan Technologies**." };
  }
  if (/^(thanks|thank you|thank u|thx|ty|ok|okay|great|nice|cool|awesome|super|good)\b/.test(low) && w.length <= 4) {
    return { reply: `You're welcome, ${firstName(user)}! Ask me anything else about ProjectX.` };
  }
  return null;
}

const HOW_TO: [RegExp, string][] = [
  [/\b(publish|post|upload|add|submit)\b.*\b(innovation|project)|\bhow.*\bpublish/, 'To publish, open **[Publish](/publish)**, fill in the title, category, description, problem, solution, links, tools and technologies, then press Publish.'],
  [/\b(connect|connection|follow|add friend|request)\b/, 'Open the innovator\'s profile and press **Connect**. They\'ll get a request; once they accept, you\'re in each other\'s circle. You can also find people in **[My Circle](/circle?tab=suggestions)**.'],
  [/\b(chat|message|dm|talk)\b/, 'You can chat with innovators you\'re connected with in **[Messages](/chat)**, or press **Message** on their profile.'],
  [/\b(avatar|profile pic|photo|bio|edit (my )?profile|privacy)\b/, 'Change your avatar, bio and privacy settings in **[My dashboard](/dashboard?tab=profile)**.'],
  [/\b(save|bookmark)\b/, 'Press **Save for Later** on any innovation. Your saved ones are in **[Saved](/saved)**.'],
  [/\b(share)\b/, 'Press **Share** on an innovation to send it to chosen connections, or to WhatsApp, Telegram, LinkedIn and more.'],
  [/\b(comment)\b/, 'Open an innovation and write in the **Comments** box at the bottom.'],
  [/\b(star|like)\b.*\b(how|can)|\bhow.*\b(star|like)\b/, 'Press the **★ Star** button on any innovation (except your own).'],
  [/\b(edit|delete|remove)\b.*\b(my )?(innovation|project)/, 'Open your innovation and use **Edit Project** or **Delete** at the top, or manage them in **[My dashboard](/dashboard)**.'],
];

export async function answerInnovator(raw: string, user: AuthUser): Promise<SarvaAnswer> {
  const text = raw.trim().replace(/[?!.]+$/, '');
  const low = text.toLowerCase();
  const w = words(text);

  const chat = smallTalk(low, w, user);
  if (chat) return chat;
  if (!w.length || (w.length <= 2 && /^(help|menu|start|sarva|options)\b/.test(low)) || /what can you do|what can i ask|how (do|to) (i )?use (you|sarva)|^help\b/.test(low)) {
    return INNOVATOR_HELP(user);
  }
  // Questions about the website itself. Skipped when a list is asked ("team innovations this week").
  const asksForInnovations = /\b(innovations?|projects?|innovators?)\b/.test(low) && !/\bhow\b|\bwhat is\b|\bwhy\b|\bcan i\b/.test(low);
  if (!asksForInnovations) {
    const faq = SITE_FAQ.find(([re]) => re.test(low));
    if (faq) return { reply: faq[1] };
  }
  if (/\bhow\b|\bwhere\b|\bcan i\b/.test(low)) {
    const hit = HOW_TO.find(([re]) => re.test(low)) ?? SITE_FAQ.find(([re]) => re.test(low));
    if (hit) return { reply: hit[1] };
  }
  if (PRIVATE.test(low)) {
    return {
      reply: "Sorry, I can only help with public information: published innovations and innovators' public profiles. I can't share contact details, chats or anything private.",
    };
  }
  if (/\b(how many|stats|statistics|total|count|numbers)\b/.test(low)) {
    const st = await platformStats();
    return {
      reply: `ProjectX right now:
- **${st.publishedInnovations}** published innovations
- **${st.innovators}** innovators
- **${st.colleges}** colleges and **${st.departments}** departments
- **${st.teamInnovations}** team innovations
- **${st.publishedThisWeek}** published in the last 7 days
- **${st.totalStars}** stars and **${st.totalVisitors}** visitors in all${
        st.topCategories.length ? `\n\nMost popular categories: ${st.topCategories.map((c) => `${c.category} (${c.innovations})`).join(', ')}` : ''
      }`,
    };
  }

  const vocab = await vocabulary();
  const asksList = /\b(list|which|what|all|show)\b/.test(low) && !/\b(innovations?|projects?|innovators?|students?)\b/.test(low);
  if (asksList && /\bcategor(y|ies)\b/.test(low)) {
    return { reply: `Categories on ProjectX:\n${vocab.categories.map((c) => `- ${c}`).join('\n')}` };
  }
  if (asksList && /\b(colleges?|departments?)\b/.test(low)) {
    return {
      reply: vocab.colleges.length
        ? `Colleges on ProjectX:\n${vocab.colleges.map((c) => `- **${c.name}**${c.departments.length ? `: ${c.departments.join(', ')}` : ''}`).join('\n')}`
        : 'No colleges have been added yet.',
    };
  }

  // College / department filters
  const used = new Set<string>();
  let college = '';
  let department = '';
  if (/\bmy college\b/.test(low) || /\bmy department\b/.test(low)) {
    const mine = await myCollegeAndDepartment(user);
    if (/\bmy college\b/.test(low)) college = mine.college;
    if (/\bmy department\b/.test(low)) {
      department = mine.department;
      college = college || mine.college;
    }
    ['college', 'department'].forEach((x) => used.add(x));
  } else {
    const c = matchCollege(text, vocab.colleges);
    if (c) {
      college = c.name;
      c.used.forEach((x) => used.add(x));
    }
  }

  // Innovators
  if (/\b(innovators?|students?|people|persons?|creators?|members?|developers?|builders?)\b/.test(low) && !/\b(innovations?|projects?)\b/.test(low)) {
    const nameTerms = w.filter((x) => !STOP.has(x) && !used.has(x) && !/^(innovators?|students?|people|persons?|creators?|members?|developers?|builders?|named|called|department|college)$/.test(x));
    const r = await searchInnovators({ query: nameTerms.join(' '), college, department, limit: 10 });
    if (!r.count) {
      return { reply: `I couldn't find innovators${nameTerms.length ? ` named "${nameTerms.join(' ')}"` : ''}${college ? ` from ${college}` : ''}${department ? ` (${department})` : ''}.` };
    }
    if (r.count === 1 && (nameTerms.length > 0 || /\b(about|details?|profile|tell me)\b/.test(low))) {
      const d = await getInnovator({ innovator_id: r.innovators[0].id });
      const links = [
        d.links.github && `[GitHub](${d.links.github})`,
        d.links.linkedin && `[LinkedIn](${d.links.linkedin})`,
        d.links.portfolio && `[Portfolio](${d.links.portfolio})`,
      ].filter(Boolean);
      return {
        reply: `**[${d.name}](${d.link})** · ${[d.department, d.college].filter(Boolean).join(' · ')}${d.bio ? `\n\n${d.bio}` : ''}${
          links.length ? `\n\n${links.join(' · ')}` : ''
        }\n\n**Published innovations (${d.innovations.length}):**${d.innovations.length ? `\n${innovationList(d.innovations.slice(0, 6))}` : ' none yet'}${
          d.teamInnovations.length ? `\n\n**Team member of:**\n${innovationList(d.teamInnovations.slice(0, 6))}` : ''
        }`,
      };
    }
    return {
      reply: `Innovators${college ? ` from ${college}` : ''}${department ? ` · ${department}` : ''}:\n${r.innovators
        .map((p) => `- [${p.name}](${p.link}) · ${p.department || p.college} · ${p.publishedInnovations} published`)
        .join('\n')}`,
    };
  }

  // Innovations
  const cat = matchCategory(text, vocab.categories);
  cat?.used.forEach((x) => used.add(x));
  const sort = /\b(most|top|best|popular|trending|starred|liked|loved|famous)\b/.test(low) ? 'most_starred' : 'newest';
  // When: today / yesterday / this week / this month
  const sinceHours = /\btoday\b|\blast 24 ?h(ou)?rs?\b/.test(low) ? 24
    : /\byesterday\b/.test(low) ? 48
    : /\b(this|last|past) week\b|\b7 days\b/.test(low) ? 24 * 7
    : /\b(this|last|past) month\b|\b30 days\b/.test(low) ? 24 * 30 : 0;
  const teamOnly = /\bteams?\b/.test(low);
  const WHEN = /^(today|yesterday|this|last|past|week|month|days?|hours?|24|7|30|24h|team|teams|new|recent|recently|latest|newest|published|posted|uploaded|added)$/;
  const terms = w.filter((x) => !STOP.has(x) && !used.has(x) && x.length > 1 && !WHEN.test(x));
  const filters = { category: cat?.name, college, sort, limit: 8, sinceHours, teamOnly };

  let r = await searchInnovations({ ...filters, terms });
  let loose = false;
  if (!r.count && terms.length > 1) {
    r = await searchInnovations({ ...filters, terms, any: true });
    loose = r.count > 0;
  }

  const wantsDetail = /\b(about|details?|explain|describe|tell me|what is|how does|info)\b/.test(low);
  if (r.count === 1 && (wantsDetail || (terms.length >= 2 && !loose))) {
    const d = await getInnovation({ innovation_id: r.innovations[0].id });
    return {
      reply: `**[${d.title}](${d.link})** by [${d.publisher.name}](/profile/${d.publisher.id}) · ${d.category} · ★ ${d.stars} · ${d.visitors} ${
        d.visitors === 1 ? 'visitor' : 'visitors'
      }${d.team.length ? `\n\n**Team (${d.team.length}):** ${d.team.map((m) => (m.id ? `[${m.name}](/profile/${m.id})` : m.name) + (m.leader ? ' (leader)' : '')).join(', ')}` : ''}

${d.summary}

**Problem:** ${d.problem}

**Solution:** ${d.solution}${d.technologies.length ? `\n\n**Technologies:** ${d.technologies.join(', ')}` : ''}${
        d.tools.length ? `\n\n**Tools:** ${d.tools.join(', ')}` : ''
      }${d.github ? `\n\n[GitHub](${d.github})` : ''}${d.live ? `${d.github ? ' · ' : '\n\n'}[Live demo](${d.live})` : ''}`,
    };
  }

  const when = sinceHours === 24 ? 'today' : sinceHours === 48 ? 'since yesterday' : sinceHours === 168 ? 'this week' : sinceHours ? 'this month' : '';
  const what = [teamOnly ? 'team' : '', cat?.name, terms.length ? `"${terms.join(' ')}"` : '', college ? `from ${college}` : '', when].filter(Boolean).join(' ');
  if (!r.count) {
    return {
      reply: `I couldn't find published innovations${what ? ` matching ${what}` : ''}. Try fewer or different words, or a category like ${vocab.categories.slice(0, 3).join(', ')}.`,
      choices: [{ label: 'Most starred innovations', message: 'most starred innovations' }],
    };
  }
  const kind = `${teamOnly ? 'team ' : ''}${cat ? `${cat.name} innovations` : 'innovations'}${terms.length ? ` matching "${terms.join(' ')}"` : ''}${college ? ` from ${college}` : ''}${when ? ` published ${when}` : ''}`;
  const heading = /\bideas?\b/.test(low)
    ? `Here are ${kind} that might spark an idea`
    : sort === 'most_starred' ? `Most starred ${kind}` : kind[0].toUpperCase() + kind.slice(1);
  return {
    reply: `${heading}${loose ? ' (some of your words)' : ''}:\n${innovationList(r.innovations)}`,
  };
}

// ---- Admin -------------------------------------------------------------------------

const ADMIN_HELP = (u: AuthUser): SarvaAnswer => ({
  reply: `Hi ${firstName(u)}! Tell me what to do, for example:
- **Find:** "find user Ravi", "show suspended accounts", "show college logins", "innovations under review"
- **Sign-in:** "change login of Ravi Kumar to ravi.k@gmail.com", "change login of JNTU CSE to JNTUCSE2"
- **Rename:** "rename Ravi Kumar to Ravi K"
- **Suspend / restore:** "suspend Ravi Kumar", "activate Ravi Kumar"
- **Delete:** "delete user Ravi Kumar", "delete innovation Smart Irrigation because duplicate"
- **Innovations:** "feature Smart Irrigation", "reject Smart Irrigation", "rename innovation Smart Irrigation to AquaSense"
- **Numbers:** "stats"

I always show you the change and wait for **Confirm**.`,
  choices: [
    { label: 'Stats', message: 'stats' },
    { label: 'Suspended accounts', message: 'show suspended accounts' },
    { label: 'Under review', message: 'innovations under review' },
  ],
});

type UserHit = Awaited<ReturnType<typeof findUsers>>['users'][number];
type InnovationHit = Awaited<ReturnType<typeof findInnovations>>['innovations'][number];

const roleLabel = (r: string) => (r === 'student' ? 'innovator' : `${r} login`);
const userLabel = (u: UserHit) => `${u.name} · ${roleLabel(u.role)}${u.college ? ` · ${u.college}` : ''}${u.status === 'suspended' ? ' · suspended' : ''}`;
const userLine = (u: UserHit) =>
  `- **${u.name}** · ${roleLabel(u.role)} · ${u.status} · ${'email' in u.signsInWith ? u.signsInWith.email : u.signsInWith.loginId}${
    u.college ? ` · ${u.college}${u.department ? ` / ${u.department}` : ''}` : ''
  }${u.role === 'student' ? ` · ${u.innovations} innovations` : ''}`;
const innovationAdminLine = (p: InnovationHit) =>
  `- [${p.title}](${p.link}) · ${p.status.replace('_', ' ')}${p.featured ? ' · ★ featured' : ''} · by ${p.publisher.name}`;

/** Finds exactly one account from what the admin typed, or explains / offers choices */
async function resolveUser(target: string, message: (id: string) => string): Promise<{ id: string } | SarvaAnswer> {
  const t = target.trim().replace(/^["']|["']$/g, '');
  const byId = t.match(/^id:(\S+)$/i);
  if (byId) return { id: byId[1] };
  const { users } = await findUsers({ query: t, limit: 8 });
  const exact = users.filter(
    (u) =>
      u.name.toLowerCase() === t.toLowerCase() ||
      ('email' in u.signsInWith && u.signsInWith.email?.toLowerCase() === t.toLowerCase()) ||
      ('loginId' in u.signsInWith && u.signsInWith.loginId?.toLowerCase() === t.toLowerCase()),
  );
  if (exact.length === 1) return { id: exact[0].id };
  if (users.length === 1) return { id: users[0].id };
  if (!users.length) {
    const { innovations } = await findInnovations({ query: t, limit: 1 });
    return {
      reply: `No account matches "${t}".${innovations.length ? ` Did you mean the innovation **${innovations[0].title}**? Say "innovation" to act on innovations.` : ' Try "find user …" to search.'}`,
    };
  }
  return {
    reply: `More than one account matches "${t}". Which one?`,
    choices: (exact.length > 1 ? exact : users).map((u) => ({ label: userLabel(u), message: message(u.id) })),
  };
}

async function resolveInnovation(target: string, message: (id: string) => string): Promise<{ id: string } | SarvaAnswer> {
  const t = target.trim().replace(/^["']|["']$/g, '');
  const byId = t.match(/^id:(\S+)$/i);
  if (byId) return { id: byId[1] };
  const { innovations } = await findInnovations({ query: t, limit: 8 });
  const exact = innovations.filter((p) => p.title.toLowerCase() === t.toLowerCase());
  if (exact.length === 1) return { id: exact[0].id };
  if (innovations.length === 1) return { id: innovations[0].id };
  if (!innovations.length) return { reply: `No innovation matches "${t}". Try "find innovation …" to search.` };
  return {
    reply: `More than one innovation matches "${t}". Which one?`,
    choices: (exact.length > 1 ? exact : innovations).map((p) => ({
      label: `${p.title} · ${p.publisher.name} · ${p.status.replace('_', ' ')}`,
      message: message(p.id),
    })),
  };
}

/** Checks the change and returns it for confirmation, or the reason it can't be done */
async function plan(name: string, input: Record<string, unknown>, me: AuthUser): Promise<SarvaAnswer> {
  try {
    const p = await planChange(name, input, me);
    return { reply: 'Please check this change:', plan: p };
  } catch (err) {
    if (err instanceof ToolError) return { reply: err.message };
    throw err;
  }
}

const isAnswer = (x: { id: string } | SarvaAnswer): x is SarvaAnswer => 'reply' in x;

export async function answerAdmin(raw: string, me: AuthUser): Promise<SarvaAnswer> {
  const text = raw
    .trim()
    .replace(/^(hey\s+)?(sarva[,:]?\s*)?/i, '')
    .replace(/^(please|kindly|can you|could you|would you)\s+/i, '')
    .replace(/\s*(please)?[.!?]*$/i, '')
    .trim();
  const low = text.toLowerCase();
  let m: RegExpMatchArray | null;

  if (!text || /^(hi|hello|hey|namaste|help|menu|start)\b/.test(low) && words(low).length <= 3 || /what can you do|^help\b/.test(low)) {
    return ADMIN_HELP(me);
  }
  if (/^(thanks|thank you|thx|ok|okay|great)\b/.test(low) && words(low).length <= 4) return { reply: `You're welcome, ${firstName(me)}!` };

  if (/^(stats|statistics|numbers|overview|dashboard)$|\bhow many\b/.test(low)) {
    const [st, users, pending] = await Promise.all([
      platformStats(),
      query<Row>("SELECT role, status, COUNT(*) AS n FROM users GROUP BY role, status"),
      queryOne<Row>("SELECT COUNT(*) AS n FROM projects WHERE status = 'under_review'"),
    ]);
    const count = (role: string, status?: string) =>
      users.filter((u) => u.role === role && (!status || u.status === status)).reduce((a, u) => a + Number(u.n), 0);
    const suspended = users.filter((u) => u.status === 'suspended').reduce((a, u) => a + Number(u.n), 0);
    return {
      reply: `ProjectX right now:
- **${st.publishedInnovations}** published innovations, **${Number(pending?.n) || 0}** under review
- **${count('student')}** innovators, **${count('college')}** college logins, **${count('department')}** department logins
- **${st.colleges}** colleges
- **${suspended}** suspended accounts`,
      choices: suspended ? [{ label: 'Show suspended accounts', message: 'show suspended accounts' }] : undefined,
    };
  }

  // Change sign-in: "change login of X to Y", "change X's email to Y"
  if (
    (m = text.match(/^(?:change|update|set)\s+(?:the\s+)?(?:login\s*id|login|user\s*id|userid|email|e-mail|sign[- ]?in(?:\s+email)?)\s+(?:of|for)\s+(.+?)\s+to\s+(\S+)$/i)) ||
    (m = text.match(/^(?:change|update|set)\s+(.+?)'s?\s+(?:login\s*id|login|user\s*id|userid|email|e-mail)\s+to\s+(\S+)$/i))
  ) {
    const value = m[2];
    const who = await resolveUser(m[1], (id) => `change login of id:${id} to ${value}`);
    return isAnswer(who) ? who : plan('change_user_login', { user_id: who.id, new_login: value }, me);
  }

  // Innovation title: "rename innovation X to Y", "change title of X to Y"
  if (
    (m = text.match(/^(?:rename|retitle)\s+(?:the\s+)?(?:innovation|project)\s+(.+?)\s+to\s+(.+)$/i)) ||
    (m = text.match(/^(?:change|update|set)\s+(?:the\s+)?title\s+(?:of\s+)?(.+?)\s+to\s+(.+)$/i))
  ) {
    const title = m[2].replace(/^["']|["']$/g, '');
    const p = await resolveInnovation(m[1], (id) => `rename innovation id:${id} to ${title}`);
    return isAnswer(p) ? p : plan('update_innovation', { innovation_id: p.id, title }, me);
  }

  // Person's name: "rename X to Y", "change name of X to Y"
  if ((m = text.match(/^(?:rename|change\s+(?:the\s+)?name\s+of|change\s+name\s+of)\s+(?:the\s+)?(?:user\s+|account\s+|innovator\s+|login\s+)?(.+?)\s+to\s+(.+)$/i))) {
    const name = m[2].replace(/^["']|["']$/g, '');
    const who = await resolveUser(m[1], (id) => `rename id:${id} to ${name}`);
    return isAnswer(who) ? who : plan('rename_user', { user_id: who.id, new_name: name }, me);
  }

  // Suspend / restore
  if ((m = text.match(/^(suspend|block|ban|deactivate|disable|activate|reactivate|unsuspend|unblock|unban|enable|restore)\s+(?:the\s+)?(?:user\s+|account\s+|innovator\s+|login\s+)?(.+)$/i))) {
    const status = /^(suspend|block|ban|deactivate|disable)$/i.test(m[1]) ? 'suspended' : 'active';
    const verb = status === 'suspended' ? 'suspend' : 'activate';
    const who = await resolveUser(m[2], (id) => `${verb} id:${id}`);
    return isAnswer(who) ? who : plan('set_user_status', { user_id: who.id, status }, me);
  }

  // Delete an innovation (optional reason)
  if ((m = text.match(/^(?:delete|remove)\s+(?:the\s+)?(?:innovation|project)\s+(.+?)(?:\s+(?:because|reason:?|as)\s+(.+))?$/i))) {
    const reason = m[2] ?? '';
    const p = await resolveInnovation(m[1], (id) => `delete innovation id:${id}${reason ? ` because ${reason}` : ''}`);
    return isAnswer(p) ? p : plan('delete_innovation', { innovation_id: p.id, reason }, me);
  }

  // Delete an account
  if ((m = text.match(/^(?:delete|remove)\s+(?:the\s+)?(?:user|account|innovator|student|login)?\s*(.+)$/i))) {
    const who = await resolveUser(m[1], (id) => `delete user id:${id}`);
    return isAnswer(who) ? who : plan('delete_user', { user_id: who.id }, me);
  }

  // Moderate innovations
  if ((m = text.match(/^(feature|unfeature|publish|unpublish|reject|approve)\s+(?:the\s+)?(?:innovation\s+|project\s+)?(.+)$/i))) {
    const verb = m[1].toLowerCase();
    const change: Record<string, unknown> =
      verb === 'feature' ? { featured: true }
      : verb === 'unfeature' ? { featured: false }
      : verb === 'reject' ? { status: 'rejected' }
      : verb === 'unpublish' ? { status: 'draft' }
      : { status: 'published' };
    const p = await resolveInnovation(m[2], (id) => `${verb} id:${id}`);
    return isAnswer(p) ? p : plan('update_innovation', { innovation_id: p.id, ...change }, me);
  }

  // Find / list
  const findMatch = text.match(/^(?:find|search|show|list|get|lookup|look up|who is|search for|show me)\s*(.*)$/i);
  const rest = (findMatch ? findMatch[1] : text).trim();
  const restLow = rest.toLowerCase();
  if (/\b(innovations?|projects?)\b/.test(restLow) || /\b(under review|pending|drafts?|rejected)\b/.test(restLow)) {
    const status = /\b(review|pending|waiting)\b/.test(restLow) ? 'under_review'
      : /\bdrafts?\b/.test(restLow) ? 'draft'
      : /\brejected\b/.test(restLow) ? 'rejected'
      : /\bpublished\b/.test(restLow) ? 'published' : undefined;
    const q = words(rest)
      .filter((x) => !/^(innovations?|projects?|under|review|pending|waiting|for|drafts?|rejected|published|all|the|with|named|called|by)$/.test(x))
      .join(' ');
    const { innovations } = await findInnovations({ query: q, status, limit: 15 });
    if (!innovations.length) return { reply: `No innovations found${status ? ` with status ${status.replace('_', ' ')}` : ''}${q ? ` matching "${q}"` : ''}.` };
    return { reply: `Innovations${status ? ` (${status.replace('_', ' ')})` : ''}${q ? ` matching "${q}"` : ''}:\n${innovations.map(innovationAdminLine).join('\n')}` };
  }

  const role = /\b(innovators?|students?)\b/.test(restLow) ? 'student'
    : /\bcollege\b/.test(restLow) ? 'college'
    : /\bdepartments?\b/.test(restLow) ? 'department'
    : /\badmins?\b/.test(restLow) ? 'admin' : undefined;
  const status = /\b(suspended|blocked|banned)\b/.test(restLow) ? 'suspended' : /\bactive\b/.test(restLow) ? 'active' : undefined;
  const q = words(rest)
    .filter((x) => !/^(users?|accounts?|all|the|innovators?|students?|college|colleges|department|departments|logins?|admins?|suspended|blocked|banned|active|named|called|with|from)$/.test(x))
    .join(' ');
  if (findMatch || role || status) {
    const { users } = await findUsers({ query: q, role, status, limit: 15 });
    if (!users.length) return { reply: `No accounts found${q ? ` matching "${q}"` : ''}.` };
    return { reply: `Accounts${q ? ` matching "${q}"` : ''}:\n${users.map(userLine).join('\n')}` };
  }

  // Anything else: search accounts and innovations for the words
  const [u, p] = await Promise.all([findUsers({ query: text, limit: 5 }), findInnovations({ query: text, limit: 5 })]);
  if (u.count || p.count) {
    return {
      reply: [
        u.count ? `Accounts matching "${text}":\n${u.users.map(userLine).join('\n')}` : '',
        p.count ? `Innovations matching "${text}":\n${p.innovations.map(innovationAdminLine).join('\n')}` : '',
      ].filter(Boolean).join('\n\n'),
    };
  }
  return { ...ADMIN_HELP(me), reply: `I didn't understand "${text}".\n\n${ADMIN_HELP(me).reply}` };
}
