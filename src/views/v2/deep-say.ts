// 조사용 보안 5가지(deep-check.ts)의 글. free-say.ts와 같은 모양으로, 리포트에 무엇을 봤고 무엇을 고칠지 적는다.
// 주소와 파일 이름은 남의 사이트에서 온 글이므로 화면에 넣을 때 esc()를 거친다. 찾은 키나 비밀번호의 값은 애초에 넘어오지 않는다.
import type { AdminState, DeepFacts, DeepItem, DeepKey, FileKind, KeyKind } from "../../db/deep-check";
import type { Lang } from "../../i18n";
import type { ItemNote } from "../../lib/report";
import type { FreeFix } from "./free-say";
import { guard } from "./guard";
import { pick } from "./layout";
import { notes } from "./notes";

export type DeepSaid = { key: DeepKey; area: "security"; state: "ok" | "no" | "na" | "info"; name: string; saw: string; fix?: FreeFix; note?: ItemNote };

const list = (xs: string[]) => [...new Set(xs)].join(", ");

export function deepItems(lang: Lang, url: string, items: DeepItem[]): DeepSaid[] {
  const l = pick(lang);
  const host = new URL(url).hostname;
  const NAME: Record<DeepKey, string> = {
    contact: l("보안 문제를 알릴 연락처가 있나요?", "Is there a contact for security issues?"),
    tls: l("오래된 암호화 방식을 막았나요?", "Is outdated encryption turned off?"),
    files: l("숨겨야 할 파일이 열리지 않나요?", "Are private files kept private?"),
    keys: l("공개된 코드에 비밀 키가 없나요?", "Is the public code free of secret keys?"),
    admin: l("관리자 페이지가 막혀 있나요?", "Are admin pages locked?"),
  };
  const FILE: Record<FileKind, string> = {
    env: l("환경 설정 파일", "environment file"),
    git: l("코드 기록(Git)", "code history (Git)"),
    zip: l("백업 묶음 파일", "backup archive"),
    sql: l("데이터베이스 백업", "database backup"),
    config: l("비밀 값이 든 설정 파일", "config file with secrets"),
    dsstore: l("폴더 목록 파일(.DS_Store)", "folder listing (.DS_Store)"),
    wpconfig: l("워드프레스 설정 백업", "WordPress config backup"),
  };
  const KEY: Record<KeyKind, string> = {
    stripe: "Stripe",
    openai: "OpenAI",
    anthropic: "Anthropic",
    aws: "AWS",
    github: "GitHub",
    slack: "Slack",
    sendgrid: "SendGrid",
    resend: "Resend",
    supabase: l("Supabase 관리자", "Supabase admin"),
    private: l("암호화 개인 키", "private key"),
  };
  const PAGE: Record<AdminState, string> = {
    closed: l("열리지 않아요", "doesn't open"),
    login: l("로그인을 요구해요", "asks for a login"),
    app: l("화면을 브라우저에서 그려서 밖에서는 알 수 없어요", "is drawn in the browser, so we can't tell from outside"),
    open: l("로그인 없이 열려요", "opens without a login"),
    dbtool: l("데이터베이스 관리 화면이 보여요", "shows a database admin tool"),
    look: l("열리는데 무슨 화면인지 직접 확인해야 해요", "opens, and someone needs to look at what it shows"),
    unread: l("답을 받지 못했어요", "didn't answer"),
  };

  const say = (i: DeepItem): { saw: string; fix?: FreeFix; note?: ItemNote } => {
    const skip = i.facts as { locked?: boolean; blocked?: boolean; notOpened?: boolean };
    if (skip.locked) return { saw: l("소유자 확인과 점검 동의를 받은 뒤에 확인해요.", "We check this once you've confirmed ownership and agreed to the check.") };
    if (skip.notOpened) return { saw: l("페이지를 보지 못해서 확인하지 못했어요.", "We couldn't see the page, so we couldn't check this.") };
    if (skip.blocked) return { saw: l("사이트가 우리 요청을 막아서 확인하지 못했어요.", "The site blocked our requests, so we couldn't check.") };
    switch (i.key) {
      case "contact": {
        const f = i.facts as DeepFacts["contact"];
        if (i.state === "ok") return { saw: l("보안 연락처 파일(security.txt)이 있어요.", "The security contact file (security.txt) is there.") };
        // 참고: 국제 표준(RFC 9116)도 선택 사항으로 본다
        return notes(lang).contact(host, f);
      }
      case "tls": {
        const f = i.facts as DeepFacts["tls"];
        if (i.state === "ok") return { saw: l("오래된 암호화 방식(TLS 1.0, 1.1)으로는 연결되지 않아요.", "It refuses outdated encryption (TLS 1.0 and 1.1).") };
        if (i.state === "na") return { saw: l("서버의 답이 분명하지 않아서 판단하지 못했어요.", "The server's answer wasn't clear, so we can't tell.") };
        const old = (f.old ?? []).map((v) => `TLS ${v}`);
        return {
          saw: l(`오래된 암호화 방식(${old.join(", ")})으로도 연결돼요.`, `It still accepts outdated encryption (${old.join(" and ")}).`),
          fix: {
            todo: l("오래된 암호화 방식을 꺼요", "Turn off outdated encryption"),
            why: l("약점이 알려진 방식이라 요즘 브라우저는 쓰지 않아요. 꺼도 요즘 기기의 방문자는 그대로 들어올 수 있어요.", "These versions have known weaknesses and current browsers don't use them. Visitors on current devices won't notice."),
            ask: l(`${host}의 최소 TLS 버전을 1.2로 올리는 방법을 알려 줘. 내 API를 쓰는 옛 프로그램이나 기기가 있는지 먼저 물어봐 줘. 내가 쓰는 호스팅이나 CDN이 무엇인지 확인하고, 어느 메뉴에서 바꾸고 어떻게 되돌리는지 순서대로 적어 줘.`, `Show me how to raise the minimum TLS version for ${host} to 1.2. First ask me whether any old programs or devices use my API. Then work out which hosting or CDN I use, and list the steps, the menus and how to undo the change.`),
            who: "self",
          },
        };
      }
      case "files": {
        const f = i.facts as DeepFacts["files"];
        if (i.state === "ok") return { saw: l("숨겨야 할 파일 7종이 모두 열리지 않았어요.", "None of the 7 kinds of private files could be opened.") };
        if (i.state === "na") return { saw: l("열린 파일은 없었지만, 일부는 답을 받지 못해서 확인하지 못했어요.", "No file opened, but some requests got no answer, so we couldn't check them all.") };
        const found = f.found ?? [];
        const paths = list(found.map((x) => x.path));
        const secret = found.some((x) => x.kind !== "dsstore");
        return {
          saw: l(`누구나 열 수 있는 파일이 있어요: ${found.map((x) => `${x.path}(${FILE[x.kind]})`).join(", ")}. 종류만 확인했고 내용은 저장하지 않았어요.`, `Anyone can open these files: ${found.map((x) => `${x.path} (${FILE[x.kind]})`).join(", ")}. We only identified what they are and didn't keep the contents.`),
          fix: {
            todo: l("숨겨야 할 파일을 막아요", "Block the private files"),
            why: secret ? l("비밀번호, 키, 코드, 고객 자료가 그대로 새어 나갈 수 있어요. 가장 먼저 고쳐 주세요.", "Passwords, keys, code or customer data can leak straight out. Fix this first.") : l("서버에 어떤 파일이 있는지 알려 주는 파일이에요.", "It reveals which files are on your server."),
            ask: l(
              `${host}에서 이 파일들이 밖에서 열려: ${paths}. 먼저 이 주소들이 404가 나오게 막고, 다음 배포부터 빠지게 해 줘. 서버의 파일을 지우기 전에는 목록을 보여 주고 내 확인을 받아 줘.${secret ? " 안에 있던 비밀번호와 키는 이미 새어 나갔다고 보고, 모두 새로 발급받는 순서를 알려 줘." : ""}`,
              `These files on ${host} can be opened by anyone: ${paths}. First make these addresses return 404, then leave the files out of future deploys. Before deleting anything from the server, show me the list and wait for my OK.${secret ? " Treat every password and key in them as leaked, and list the steps to replace each one." : ""}`,
            ),
            who: "ai",
          },
        };
      }
      case "keys": {
        const f = i.facts as DeepFacts["keys"];
        const n = f.files ?? 0;
        const google = f.google ? l(` 브라우저용 Google 키가 ${f.google}개 보여요. 공개돼도 되는 키지만, 내 사이트에서만 쓰이게 제한했는지 확인해 주세요.`, ` We saw ${f.google} Google browser ${f.google === 1 ? "key" : "keys"}. These may be public, but check that each is restricted to your site.`) : "";
        if (i.state === "ok") return { saw: l(`첫 화면이 불러오는 코드 ${n}개에서 비밀 키를 찾지 못했어요.`, `We found no secret keys in the ${n} code ${n === 1 ? "file" : "files"} your home page loads.`) + google };
        if (i.state === "na") return { saw: l(`코드 ${n}개에서는 비밀 키를 찾지 못했지만, ${f.unread ?? 0}개는 읽지 못했어요.`, `We found no secret keys in ${n} code ${n === 1 ? "file" : "files"}, but couldn't read ${f.unread ?? 0} more.`) + google };
        const found = f.found ?? [];
        const kinds = list(found.map((x) => KEY[x.kind])), files = list(found.map((x) => x.file));
        return {
          saw: l(`누구나 볼 수 있는 코드에 비밀 키처럼 보이는 값이 있어요: ${kinds} (${files}). 값은 저장하지 않았어요.`, `Code that anyone can read has what looks like a secret key: ${kinds} (${files}). We didn't keep the value.`) + google,
          fix: {
            todo: l("공개된 키를 새로 바꾸고 서버로 옮겨요", "Replace the exposed keys and move them to the server"),
            why: l("이 키를 본 사람이 내 계정으로 돈을 쓰거나 자료를 읽을 수 있어요. 가장 먼저 고쳐 주세요.", "Anyone who has seen the key could spend your money or read your data. Fix this first."),
            ask: l(
              `${host}의 공개된 코드(${files})에 ${kinds} 키가 들어 있어. 이 키로 무엇을 할 수 있는지부터 알려 줘. 돈을 쓰거나 고객 자료를 볼 수 있는 키면 바로 폐기하고 새로 발급받는 순서를 알려 줘. 폐기하면 무엇이 멈추는지도 말해 줘. 그 밖의 키면 새 키를 배포한 뒤 바로 폐기하게 해 줘. 다른 사람이 이 키를 썼는지 사용 기록을 보는 방법도 알려 줘. 이 키를 쓰는 기능은 서버 코드로 옮기고, 키는 환경 변수에서 읽게 바꿔 줘. 새 키가 브라우저로 나가는 코드에 들어가지 않는지도 확인해 줘.`,
              `The public code on ${host} (${files}) contains a ${kinds} key. First tell me what this key can do. If it can spend money or read customer data, show me how to revoke it right away and get a new one, and tell me what will stop working. Otherwise, have me revoke it as soon as a new key is deployed. Also show me how to check the usage log for anyone else using it. Move the features that use it to server code and read the key from an environment variable. Check that the new key never ends up in code sent to the browser.`,
            ) + guard(lang),
            who: "ai",
          },
        };
      }
      case "admin": {
        const f = i.facts as DeepFacts["admin"];
        const pages = f.pages ?? [];
        const open = pages.filter((p) => p.state === "open" || p.state === "dbtool");
        if (i.state === "ok") return { saw: l(`흔히 쓰는 관리자 주소 ${pages.length}개가 모두 막혀 있거나 로그인을 요구했어요.`, `All ${pages.length} common admin addresses were closed or asked for a login.`) };
        const line = (xs: typeof pages) => xs.map((p) => (lang === "ko" ? `${p.path}: ${PAGE[p.state]}` : `${p.path} ${PAGE[p.state]}`)).join(lang === "ko" ? ". " : "; ");
        if (i.state === "na") return { saw: `${line(pages.filter((p) => p.state !== "closed" && p.state !== "login"))}.`.replace(/\.\.$/, ".") };
        const paths = list(open.map((p) => p.path));
        return {
          saw: `${line(open)}.`.replace(/\.\.$/, "."),
          fix: {
            todo: l("관리자 페이지에 로그인을 걸어요", "Put a login in front of admin pages"),
            why: l("누구나 들어와서 자료를 보거나 바꿀 수 있어요.", "Anyone could walk in and read or change your data."),
            ask: l(`${host}의 ${paths} 화면이 로그인 없이 보여. 서버에서 로그인과 관리자 권한을 확인한 뒤에만 열리게 해 줘. 화면만 숨기지 말고, 이 화면이 쓰는 API도 같은 방법으로 막아 줘.`, `${paths} on ${host} can be seen without logging in. Make the server check for a login and admin rights before showing it. Don't just hide the screen: protect the API behind it the same way.`) + guard(lang),
            who: "ai",
          },
        };
      }
    }
  };
  return items.map((i) => {
    const d = say(i);
    return { key: i.key, area: "security", state: d.note ? "info" : i.state, name: NAME[i.key], saw: d.saw, ...(i.state === "no" && d.fix ? { fix: d.fix } : {}), ...(d.note ? { note: d.note } : {}) };
  });
}
