export type ResultSection = {
  id: string;
  title: string;
  body: string;
};

export const DECADE_HEADING = "## 나의 10년 흐름";
export const OUTLOOK_HEADING = "## 십 년의 갈림길";
export const CYCLE_HEADING = "## 나의 생애 흐름";

export function lifeOverview(text: string) {
  return text.split(DECADE_HEADING)[0].trimEnd();
}

function cleanTitle(raw: string): string {
  return raw.replace(/[*_#\[\]【】■●◆]/g, "").replace(/[:：]\s*$/, "").trim();
}

function headingFromLine(line: string): string | null {
  const t = line.trim();
  if (!t || t.length > 40) return null;

  const markdown = t.match(/^#{1,3}\s+(.+)$/);
  if (markdown) return cleanTitle(markdown[1]);

  const bracket = t.match(/^[【\[]\s*([^\]】]{1,18})\s*[】\]]\s*:?\s*$/);
  if (bracket) return cleanTitle(bracket[1]);

  const labeled = t.match(/^(?:■|●|◆)\s*(.{1,18})$/);
  if (labeled) return cleanTitle(labeled[1]);

  const numbered = t.match(/^(?:\d+[.)]\s*|[①-⑳]\s+)(.{1,18})$/);
  if (numbered) return cleanTitle(numbered[1]);

  return null;
}

function splitByHeadings(lines: string[]): ResultSection[] | null {
  const sections: ResultSection[] = [];
  let currentTitle = "";
  let currentBody: string[] = [];

  const flush = () => {
    const body = currentBody.join("\n").trim();
    if (!currentTitle && !body) return;
    sections.push({
      id: `section-${sections.length + 1}`,
      title: currentTitle || "여는 글",
      body,
    });
    currentBody = [];
  };

  for (const line of lines) {
    const heading = headingFromLine(line);
    if (heading) {
      if (currentTitle || currentBody.some((l) => l.trim())) flush();
      currentTitle = heading;
      continue;
    }
    currentBody.push(line);
  }
  flush();

  return currentTitle ? sections : null;
}

function splitByParagraphs(text: string): ResultSection[] {
  const chunks = text
    .split(/\n{2,}/)
    .map((chunk) => chunk.trim())
    .filter(Boolean);

  const sections: ResultSection[] = [];
  for (const chunk of chunks) {
    const firstLine = chunk.split("\n")[0]?.trim() ?? "";
    const hasTitle = firstLine.length <= 18 && chunk.includes("\n") && !/[.!?]$/.test(firstLine);
    const previous = sections.at(-1);
    if (!hasTitle && previous) {
      previous.body += "\n\n" + chunk;
    } else {
      sections.push({
        id: `section-${sections.length + 1}`,
        title: hasTitle ? firstLine : "한눈에 보는 흐름",
        body: hasTitle ? chunk.slice(firstLine.length).trim() : chunk,
      });
    }
  }
  return sections;
}

// AI 응답 맨 끝에 "...상단의 [👑 프리미엄 총 사주운세]에서 확인하실 수 있습니다." 같은
// 유료 안내 문장이 본문에 섞여 나오는 경우가 많아, 긴 풀이 본문과 뒤섞이지 않도록 따로 분리한다.
// 문구는 AI가 매번 조금씩 다르게 생성하므로 완벽한 패턴 매칭은 불가능하며,
// "프리미엄"을 언급하며 안내성 어미로 끝나는 마지막 문장을 휴리스틱으로 찾아낸다.
// 실제 응답으로 확인해보니 무료 결과는 "스탠다드"로, 유료 결과는 "프리미엄"으로 업셀하는
// 문장이 각각 붙어 나온다 — 두 경우 모두 잡히도록 키워드를 OR로 묶는다.
const PREMIUM_CTA_SENTENCE = /(?:^|[.!?]\s+|\n)([^\n.!?]*(?:프리미엄|스탠다드)[^\n.!?]*(?:확인하실 수 있습니다|확인해\s*보세요|확인하세요|만나보세요|이용해\s*보세요)[.!?]?)\s*$/;

export function extractPremiumCta(raw: string): { body: string; cta: string | null } {
  const match = raw.match(PREMIUM_CTA_SENTENCE);
  if (!match || match.index === undefined) return { body: raw, cta: null };

  const cta = match[1].trim();
  const cutAt = match.index + (match[0].startsWith("\n") || /[.!?]\s+$/.test(match[0].slice(0, match[0].length - match[1].length)) ? match[0].length - match[1].length : 0);
  const body = raw.slice(0, cutAt).trim();
  // 안전장치: 잘라낸 결과가 이상하게 비어버리면(패턴 오탐) 원문을 그대로 쓰고 CTA는 버린다.
  if (!body) return { body: raw, cta: null };
  return { body, cta };
}

// ResultReading이 섹션 본문과는 별도로 유료 안내 배너를 그리는 데 쓴다.
export function getPremiumCta(raw: string): string | null {
  const withoutSuffix = raw.split("@@@")[0].replaceAll("**", "").trim();
  return extractPremiumCta(withoutSuffix).cta;
}

export function splitSajuResultSections(raw: string): ResultSection[] {
  const withoutSuffix = raw.split("@@@")[0].replaceAll("**", "").trim();
  const { body } = extractPremiumCta(withoutSuffix);
  const cleaned = body.trim();
  if (!cleaned) return [];

  const lines = cleaned.split("\n");
  return splitByHeadings(lines) ?? splitByParagraphs(cleaned);
}
