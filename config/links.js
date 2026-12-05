/*
 * 저장소 링크 설정 파일
 * ─────────────────────────────────────────────
 * 회사 저장소(NAS, SharePoint, Git, PLM, 드라이브 등)가 준비되면
 * 아래 각 칸의 url 에 주소만 붙여 넣으면 됩니다.
 *  - url 이 비어 있으면 화면에 "연결 대기" 로 표시됩니다.
 *  - 브라우저 화면에서 직접 추가한 링크는 이 브라우저에만 저장됩니다.
 *    (화면 하단 "설정 내보내기" 로 JSON 을 받아 이 파일에 옮겨 두면 영구 보관)
 *
 * 경로 예시
 *   https://company.sharepoint.com/sites/inductor/...
 *   https://github.com/조직/저장소
 *   file://///nas01/설계/인덕터/          (사내 NAS, 브라우저 정책에 따라 제한될 수 있음)
 */
window.HUB_CONFIG = {
  owner: "인덕터 설계",
  groups: [
    {
      id: "spec",
      stage: 1,
      title: "사양 정의",
      hint: "고객 요구사항, 인덕턴스·정격전류·사이즈 목표",
      links: [
        { name: "고객 사양서 / RFQ", url: "" },
        { name: "요구사항 추적표", url: "" }
      ]
    },
    {
      id: "core",
      stage: 2,
      title: "코어·재료 선정",
      hint: "페라이트, 메탈 파우더, 메탈 컴포지트 재질 데이터",
      links: [
        { name: "코어 재질 데이터시트", url: "" },
        { name: "코어 형상 라이브러리 (Ae, le, AL)", url: "" }
      ]
    },
    {
      id: "winding",
      stage: 3,
      title: "권선·구조 설계",
      hint: "턴 수, 선경, 권선 방식, 단자 구조",
      links: [
        { name: "설계 계산 시트", url: "" },
        { name: "2D/3D 도면 (CAD)", url: "" }
      ]
    },
    {
      id: "sim",
      stage: 4,
      title: "해석·시뮬레이션",
      hint: "자기장 해석, 손실, 열 해석",
      links: [
        { name: "FEM 해석 프로젝트 (Maxwell / FEMM 등)", url: "" },
        { name: "해석 결과 보고서", url: "" }
      ]
    },
    {
      id: "proto",
      stage: 5,
      title: "시제품 제작",
      hint: "샘플 제작 의뢰, 공정 조건",
      links: [
        { name: "샘플 제작 의뢰서", url: "" },
        { name: "BOM / 자재 목록", url: "" }
      ]
    },
    {
      id: "measure",
      stage: 6,
      title: "측정·검증",
      hint: "L, DCR, Isat, Irms, SRF, 임피던스 특성",
      links: [
        { name: "LCR 미터 측정 데이터", url: "" },
        { name: "DC Bias / 온도상승 시험 데이터", url: "" }
      ]
    },
    {
      id: "rel",
      stage: 7,
      title: "신뢰성 시험",
      hint: "AEC-Q200 등 환경·내구 시험",
      links: [
        { name: "신뢰성 시험 계획서", url: "" },
        { name: "신뢰성 시험 보고서", url: "" }
      ]
    },
    {
      id: "mp",
      stage: 8,
      title: "양산 이관",
      hint: "승인원, 공정 관리, 변경 이력",
      links: [
        { name: "승인원 / 제품 데이터시트", url: "" },
        { name: "설계 변경 이력 (ECN)", url: "" }
      ]
    }
  ],
  /* 공정 단계와 무관하게 자주 여는 곳 */
  shared: [
    { name: "팀 공유 드라이브", url: "" },
    { name: "코드·스크립트 저장소 (Git)", url: "" },
    { name: "PLM / 문서 관리 시스템", url: "" },
    { name: "협력사·자재 업체 연락처", url: "" }
  ]
};
