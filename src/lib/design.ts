// 새 디자인을 어디까지 켰는지(env.NEW_DESIGN).
// 0: 끔. 1: 첫 화면·조사·샘플·요금·연구·점검·운영자 소개 + 모든 페이지의 상단·하단(12/15 공개). 2: 나머지 페이지의 본문까지 모두.
export type DesignLevel = 0 | 1 | 2;

export const designLevel = (env: { NEW_DESIGN?: string }): DesignLevel => (env.NEW_DESIGN === "2" ? 2 : env.NEW_DESIGN === "1" ? 1 : 0);
