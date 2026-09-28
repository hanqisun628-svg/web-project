const charts = {};
const panels = document.querySelectorAll(".panel");
const buttons = document.querySelectorAll("[data-panel]");
const statusEl = document.querySelector("#status");

// 탭 전환: 선택한 section만 보이고 나머지는 hidden
function showPanel(id) {
  for (const panel of panels) {
    panel.hidden = panel.id !== id;
  }
  for (const button of buttons) {
    button.setAttribute("aria-pressed", String(button.dataset.panel === id));
  }
  // 숨겨져 있던 그래프는 폭을 다시 계산해야 함
  requestAnimationFrame(function () {
    if (charts[id]) charts[id].resize();
  });
}

for (const button of buttons) {
  button.addEventListener("click", function () {
    showPanel(button.dataset.panel);
  });
}

// 나라별로 연도 순 정렬된 시계열을 만듦
function buildSeries(rows) {
  const map = {};
  for (const row of rows) {
    const code = row.Code;
    if (!map[code]) {
      map[code] = { name: row.Country, years: [], values: [] };
    }
    map[code].years.push(Number(row.Year));
    map[code].values.push(Number(row.GDP_per_capita_USD));
  }
  for (const code of Object.keys(map)) {
    const s = map[code];
    const pairs = s.years
      .map(function (y, i) { return [y, s.values[i]]; })
      .sort(function (a, b) { return a[0] - b[0]; });
    s.years = pairs.map(function (p) { return p[0]; });
    s.values = pairs.map(function (p) { return p[1]; });
  }
  return map;
}

function drawCharts(rows) {
  const series = buildSeries(rows);

  // 시계열 예시가 필요해서 미국의 연도 목록을 공통 축으로 사용
  const years = series["US"].years;

  // ---- 그래프 1: 선 그래프 (연도별 추이) ----
  const lineCodes = ["KR", "US", "JP", "CN"];
  const lineColors = {
    KR: "#7455e9",
    US: "#2f9e44",
    JP: "#e8590c",
    CN: "#1971c2"
  };
  const datasets = lineCodes.map(function (code) {
    const s = series[code];
    return {
      label: s.name,
      data: s.values,
      borderColor: lineColors[code],
      backgroundColor: lineColors[code],
      tension: 0.25,
      pointRadius: 2,
      borderWidth: 2
    };
  });

  charts.trend = new Chart(document.querySelector("#chart-trend"), {
    type: "line",
    data: { labels: years, datasets: datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: "bottom" }
      },
      scales: {
        x: { title: { display: true, text: "연도" } },
        y: {
          title: { display: true, text: "1인당 GDP (US$)" },
          beginAtZero: true
        }
      }
    }
  });

  // ---- 그래프 2: 가로 막대 (2023년 국가별 비교) ----
  const latestYear = Math.max.apply(null, years);
  const compare = Object.keys(series)
    .map(function (code) {
      const s = series[code];
      const idx = s.years.indexOf(latestYear);
      return { name: s.name, value: s.values[idx] };
    })
    .sort(function (a, b) { return a.value - b.value; });

  charts.compare = new Chart(document.querySelector("#chart-compare"), {
    type: "bar",
    data: {
      labels: compare.map(function (d) { return d.name; }),
      datasets: [{
        label: "1인당 GDP (US$)",
        data: compare.map(function (d) { return d.value; }),
        backgroundColor: "#7455e9",
        borderRadius: 6
      }]
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false }
      },
      scales: {
        x: { beginAtZero: true, title: { display: true, text: "1인당 GDP (US$)" } }
      }
    }
  });
}

// 배포된 CSV를 읽음 (GitHub Pages에서 ./data/... 로 접근)
Papa.parse("./data/gdp_per_capita.csv", {
  download: true,
  header: true,
  skipEmptyLines: "greedy",
  complete: function (results) {
    const required = ["Country", "Code", "Year", "GDP_per_capita_USD"];
    const fields = results.meta.fields || [];

    if (results.errors.length > 0 || !required.every(function (name) {
      return fields.includes(name);
    })) {
      statusEl.textContent = "CSV 형식과 열 이름을 확인하세요.";
      return;
    }

    const rows = results.data.filter(function (row) {
      return row.Year !== "" &&
        row.GDP_per_capita_USD !== "" &&
        Number.isFinite(Number(row.Year)) &&
        Number.isFinite(Number(row.GDP_per_capita_USD));
    });

    if (rows.length === 0) {
      statusEl.textContent = "그래프로 표시할 행이 없습니다.";
      return;
    }

    drawCharts(rows);
    showPanel("trend");
    statusEl.textContent = rows.length + "행 표시 / 제외한 행: " + (results.data.length - rows.length);
  },
  error: function () {
    statusEl.textContent = "CSV 경로와 네트워크를 확인하세요.";
  }
});