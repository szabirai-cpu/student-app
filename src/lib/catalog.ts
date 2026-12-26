// Service catalog, cancel guides, student deals and phone-brand reminder fixes.
// Carried over from the HTML prototype (docs/prototype.html). Prices are approximate and in the listed currency (USD unless cur is set).
import type { Currency } from './money'

export interface CatalogItem {
  n: string            // display name
  c: string            // category
  p: number            // typical price
  cur?: Currency       // price currency, USD when absent
  cy?: 'month' | 'year'
  col: string          // brand colour for the avatar
  plans?: string[]
  share?: number       // 1 = commonly shared
  hike?: { from: number; to: number; cur: Currency }
  st?: number          // student price in USD per month (0 = free)
  stHow?: string
  url?: string         // cancel or account page
  tip: string
  g: string            // onboarding chip group
  alias?: string[]     // merchant names seen in bank alerts
}

export const CATALOG: CatalogItem[] = [
 {n:'Netflix',c:'Entertainment',p:15.49,col:'#E50914',plans:['Standard','Premium'],share:1,hike:{from:22.99,to:24.99,cur:'USD'},url:'https://www.netflix.com/cancelplan',tip:'Often shared · split it',g:'Streaming'},
 {n:'Spotify',c:'Music',p:11.99,col:'#1DB954',st:5.99,stHow:'Verify with SheerID using your school email. You re-verify every 12 months.',url:'https://www.spotify.com/account/',tip:'Student plan available',g:'Music'},
 {n:'YouTube Premium',c:'Entertainment',p:13.99,col:'#E62117',st:7.99,stHow:'Go to YouTube › Purchases and memberships › Student. Verify with SheerID. Re-check every year.',url:'https://www.youtube.com/paid_memberships',tip:'Student plan available',g:'Streaming',alias:['youtube','google *youtube']},
 {n:'ChatGPT Plus',c:'AI & productivity',p:20,col:'#10A37F',url:'https://chatgpt.com/#settings/Subscription',tip:'Monthly',g:'AI',alias:['openai','chatgpt']},
 {n:'Claude Pro',c:'AI & productivity',p:20,col:'#C2643F',url:'https://claude.ai/settings/billing',tip:'Monthly',g:'AI',alias:['anthropic','claude.ai']},
 {n:'Perplexity Pro',c:'AI & productivity',p:20,col:'#1F7F86',url:'https://www.perplexity.ai/settings/account',tip:'Free trials come up often',g:'AI',alias:['perplexity']},
 {n:'Notion Plus',c:'Study',p:10,col:'#37352F',st:0,stHow:'Notion’s education plan is free. Sign up or switch your account to your school email.',url:'https://www.notion.so/profile/plans',tip:'Free for students',g:'Study',alias:['notion']},
 {n:'Canva Pro',c:'Design',p:14.99,col:'#00A7B5',st:0,stHow:'Free through Canva for Education if your school is signed up. Ask your school or check with your school email.',url:'https://www.canva.com/settings/billing-and-plans',tip:'Free trial · free on some school accounts',g:'Study',alias:['canva']},
 {n:'iCloud+',c:'Storage',p:0.99,col:'#3693F3',plans:['50 GB','200 GB','2 TB'],url:'https://support.apple.com/en-us/108047',tip:'Monthly',g:'Storage',alias:['icloud','apple.com/bill']},
 {n:'Google One',c:'Storage',p:1.99,col:'#4285F4',url:'https://one.google.com/settings',tip:'Monthly or yearly',g:'Storage',alias:['google one','google storage']},
 {n:'Apple Music',c:'Music',p:10.99,col:'#FA243C',st:5.99,stHow:'Verify through UNiDAYS in the Music app.',url:'https://support.apple.com/en-us/118428',tip:'Student plan available',g:'Music'},
 {n:'Disney+',c:'Entertainment',p:13.99,col:'#113CCF',url:'https://www.disneyplus.com/account',tip:'Monthly',g:'Streaming',alias:['disney']},
 {n:'Prime Video',c:'Entertainment',p:8.99,col:'#00A8E1',st:7.49,stHow:'Prime Student: 6-month free trial, then about half price. Verify with your school email.',url:'https://www.amazon.com/mc',tip:'Student price via Prime Student',g:'Streaming',alias:['amazon prime','amzn','prime video']},
 {n:'Duolingo Super',c:'Study',p:59.99,cy:'year',col:'#58CC02',url:'https://www.duolingo.com/settings/subscription',tip:'Monthly or yearly',g:'Study',alias:['duolingo']},
 {n:'Microsoft 365',c:'AI & productivity',p:99.99,cy:'year',col:'#D83B01',st:0,stHow:'Office 365 A1 is free at many schools. Sign in at office.com with your school account.',url:'https://account.microsoft.com/services',tip:'Family plan splits 6 ways',share:1,g:'Study',alias:['microsoft','msft']},
 {n:'Adobe Creative Cloud',c:'Design',p:59.99,col:'#FA0F00',st:19.99,stHow:'Adobe’s student plan. Verify with your school email at checkout.',url:'https://account.adobe.com/plans',tip:'Big student discount',g:'Study',alias:['adobe']},
 {n:'GitHub Copilot',c:'AI & productivity',p:10,col:'#6E40C9',st:0,stHow:'Free with the GitHub Student Developer Pack.',url:'https://github.com/settings/billing',tip:'Free with Student Pack',g:'AI',alias:['github']},
 {n:'Grammarly Premium',c:'Study',p:12,col:'#15C39A',url:'https://account.grammarly.com/subscription',tip:'Monthly',g:'Study',alias:['grammarly']},
 {n:'Quizlet Plus',c:'Study',p:35.99,cy:'year',col:'#4255FF',url:'https://quizlet.com/account',tip:'Yearly',g:'Study',alias:['quizlet']},
 {n:'Chegg Study',c:'Study',p:15.95,col:'#EB7100',url:'https://www.chegg.com/my/orders',tip:'Monthly',g:'Study',alias:['chegg']},
 {n:'Crunchyroll',c:'Entertainment',p:7.99,col:'#F47521',url:'https://www.crunchyroll.com/account/membership',tip:'Monthly',g:'Streaming'},
 {n:'Xbox Game Pass',c:'Gaming',p:16.99,col:'#107C10',url:'https://account.microsoft.com/services',tip:'Monthly',g:'Streaming',alias:['xbox']},
 {n:'Chorki',c:'Entertainment',p:99,cur:'BDT',col:'#D7182A',tip:'Bangladesh · approx. price',g:'Local',alias:['chorki']},
 {n:'Hoichoi',c:'Entertainment',p:149,cur:'BDT',col:'#E21B23',tip:'Bangladesh & India · approx. price',g:'Local',alias:['hoichoi']},
 {n:'Bongo',c:'Entertainment',p:79,cur:'BDT',col:'#F26522',tip:'Bangladesh · approx. price',g:'Local',alias:['bongo']},
 {n:'JioCinema Premium',c:'Entertainment',p:29,cur:'INR',col:'#C1006A',tip:'India · approx. price',g:'Local',alias:['jiocinema','jio']},
 {n:'Disney+ Hotstar',c:'Entertainment',p:149,cur:'INR',col:'#0F1F5C',tip:'India · approx. price',g:'Local',alias:['hotstar']},
 {n:'Phone plan',c:'Bills',p:15,col:'#5B6B8C',tip:'Track bills next to subs',g:'Bills',alias:['grameenphone','robi','airtel','jio prepaid','mobile']},
 {n:'Gym membership',c:'Bills',p:25,col:'#7A5C3E',tip:'Bills count toward your allowance',g:'Bills',alias:['gym','fitness']},
 {n:'Transport pass',c:'Bills',p:40,col:'#3E7A5C',tip:'Monthly pass',g:'Bills',alias:['transit','metro']},
];

export const CANCEL_GUIDES: Record<string, string[]> = {
 'Netflix':['Open netflix.com in a browser and sign in.','Go to Account, then Membership.','Tap Cancel membership.','Confirm with Finish cancellation and keep the email.'],
 'Spotify':['Open spotify.com/account in a browser (not the app).','Go to Manage your plan.','Tap Change plan, then Cancel Premium.','Confirm and keep the confirmation email.'],
 'YouTube Premium':['Open YouTube and go to Purchases and memberships.','Pick YouTube Premium.','Tap Deactivate, then Continue to cancel.','Confirm, and keep the confirmation email.'],
 'ChatGPT Plus':['Open chatgpt.com and sign in.','Tap your profile, then Settings.','Open Subscription and tap Manage.','Choose Cancel plan and confirm.'],
 'Canva Pro':['Open canva.com and sign in.','Go to Settings, then Billing & plans.','Pick Canva Pro and tap Cancel subscription.','Confirm and check for the email.'],
 'Perplexity Pro':['Open perplexity.ai and sign in.','Go to Settings, then Account.','Tap Manage subscription.','Cancel and confirm.'],
};

export const STUDENT_DEALS: { n: string; d: string; col: string }[] = [
 {n:'GitHub Student Developer Pack',d:'Free developer tools, Copilot included',col:'#24292F'},
 {n:'Apple Music Student',d:'Student price for music, Apple TV+ included',col:'#FA243C'},
 {n:'Amazon Prime Student',d:'Long free trial, then a student price',col:'#00A8E1'},
 {n:'Figma Education',d:'Free professional plan for students',col:'#A259FF'},
 {n:'JetBrains Student',d:'Free IDEs while you study',col:'#E8484A'},
 {n:'Microsoft Office A1',d:'Free Office through your school',col:'#D83B01'},
];

export const BRAND_FIXES: Record<string, string[]> = {
 'Samsung':['Settings › Apps › Subwise › Battery › choose Unrestricted.','Settings › Battery › Background usage limits › remove Subwise from Sleeping apps.'],
 'Xiaomi / Redmi':['Settings › Apps › Subwise › Battery saver › No restrictions.','Turn on Autostart for Subwise in the Security app.'],
 'Oppo / Realme':['Settings › Battery › More settings › Optimise battery use › Subwise › Don’t optimise.','Allow Auto launch for Subwise.'],
 'Vivo':['Settings › Battery › Background power consumption › allow Subwise.','i Manager › App manager › Autostart › on.'],
 'Pixel / stock Android':['Settings › Apps › Subwise › App battery usage › Unrestricted.'],
 'iPhone':['Settings › Notifications › Subwise › Allow, with Time Sensitive on.','Make sure Focus modes allow Subwise.'],
};

export const CATEGORIES = ['Entertainment', 'Music', 'AI & productivity', 'Study', 'Design', 'Storage', 'Gaming', 'Bills', 'Other']

/** Finds a catalog entry by exact name, or by a subscription name that starts with it ("Spotify Premium Student" → Spotify). */
export function catalogFor(name: string): CatalogItem | undefined {
  const low = String(name).toLowerCase()
  return CATALOG.find((c) => c.n.toLowerCase() === low) ?? CATALOG.find((c) => low.startsWith(c.n.toLowerCase()))
}
