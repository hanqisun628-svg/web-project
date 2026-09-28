// 캠퍼스 세 장소 탐험: 버튼 클릭 → 해당 장소만 표시 (새로고침 없음)
const buttons = document.querySelectorAll("[data-place]");
const sections = document.querySelectorAll(".place");

function showPlace(id) {
  // 보이는 장소는 id가 일치하는 section 하나만, 나머지는 숨김
  for (const section of sections) {
    section.hidden = section.id !== id;
  }

  // 어떤 버튼이 선택되었는지 보조 기술에도 알려줌
  for (const button of buttons) {
    const active = button.dataset.place === id;
    button.setAttribute("aria-pressed", String(active));
  }
}

for (const button of buttons) {
  button.addEventListener("click", function () {
    showPlace(button.dataset.place);
  });
}

// 첫 접속에는 학교정문이 선택된 상태
showPlace("school");