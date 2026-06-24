(() => {
  'use strict';

  const chartEl = document.getElementById('chart');
  const chart = echarts.init(chartEl, null, { renderer: 'canvas' });
  const relationEntries = Object.entries(poemDetails);
  let activeRelation = null;
  let activeSchool = null;
  let toastTimer = null;

  const softCategoryColors = {
    '浪漫派': '#e5a85f',
    '现实派': '#d46b5d',
    '山水田园': '#6ea783',
    '边塞诗派': '#618db4',
    '中唐诗人': '#62aa9d',
    '古文运动': '#a56768',
    '晚唐诗人': '#927eb6',
    '其他': '#aa9f96'
  };
  const softRelationColors = {
    '挚友': '#c85b4d',
    '忘年交': '#d69745',
    '诗友': '#538d67',
    '道友': '#8b565b',
    '师友': '#547fa5',
    '唱和': '#579b90',
    '无交集': '#b3aaa3',
    '其他友情': '#8f8580'
  };

  const nodes = poetsData.map((poet) => ({
    id: poet.id,
    name: poet.name,
    value: poet.symbolSize,
    symbolSize: Math.max(32, poet.symbolSize * .82),
    category: poet.category,
    poet,
    itemStyle: {
      color: softCategoryColors[poet.category] || softCategoryColors['其他'],
      borderColor: '#fef9ed',
      borderWidth: poet.id === '李白' ? 4 : 2,
      shadowBlur: poet.id === '李白' ? 28 : 12,
      shadowColor: 'rgba(93,82,75,.16)'
    },
    label: {
      formatter: poet.poems?.length ? `{name|${poet.name}} {book|·}` : `{name|${poet.name}}`,
      rich: {
        name: {
          color: '#5d524b',
          fontFamily: '"Songti SC", "STSong", serif',
          fontSize: poet.id === '李白' ? 18 : 13,
          fontWeight: poet.id === '李白' ? 600 : 400,
          padding: [7, 0, 0, 0]
        },
        book: { color: '#a67c52', fontSize: 15, padding: [7, 0, 0, 1] }
      }
    }
  }));

  const links = relationEntries.map(([key, detail]) => {
    const [source, target] = key.split('-');
    return {
      source,
      target,
      value: detail.relation,
      detail,
      lineStyle: {
        color: softRelationColors[detail.relation] || softRelationColors['其他友情'],
        width: detail.relation === '无交集' ? 1 : 1.7,
        type: detail.relation === '无交集' ? 'dashed' : 'solid',
        opacity: detail.relation === '无交集' ? .45 : .68,
        curveness: .18
      }
    };
  });

  const option = {
    animationDuration: 1300,
    animationEasingUpdate: 'cubicOut',
    backgroundColor: 'transparent',
    tooltip: {
      confine: true,
      padding: [12, 14],
      borderWidth: 1,
      borderColor: 'rgba(93,82,75,.18)',
      backgroundColor: 'rgba(254,249,237,.96)',
      textStyle: { color: '#5d524b', fontSize: 12, lineHeight: 20 },
      extraCssText: 'box-shadow:0 14px 40px rgba(93,82,75,.12);border-radius:4px;',
      formatter(params) {
        if (params.dataType === 'node') {
          const p = params.data.poet;
          return `<b style="font-size:16px">${p.name}</b><br>${p.title} · ${p.lifespan}<br>${p.category}<br><span style="color:#877970">点击查看完整档案</span>`;
        }
        return `<b>${params.data.source} × ${params.data.target}</b><br>${params.data.value}<br><span style="color:#877970">点击阅读交往故事</span>`;
      }
    },
    series: [{
      type: 'graph',
      layout: 'force',
      data: nodes,
      links,
      roam: true,
      draggable: true,
      focusNodeAdjacency: true,
      zoom: .92,
      center: ['56%', '52%'],
      force: {
        repulsion: 420,
        gravity: .055,
        edgeLength: [110, 230],
        friction: .58,
        layoutAnimation: true
      },
      label: { show: true, position: 'bottom', distance: 6 },
      labelLayout: { hideOverlap: true },
      emphasis: {
        focus: 'adjacency',
        scale: 1.12,
        itemStyle: {
          borderColor: '#5d524b',
          borderWidth: 2,
          shadowBlur: 30,
          shadowColor: 'rgba(93,82,75,.25)'
        },
        lineStyle: { width: 3, opacity: 1 }
      }
    }]
  };

  chart.setOption(option);
  document.getElementById('poet-count').textContent = poetsData.length;
  document.getElementById('relation-count').textContent = links.length;

  function countRelations(type) {
    return links.filter((link) => link.value === type).length;
  }

  function countSchool(type) {
    return poetsData.filter((poet) => poet.category === type).length;
  }

  function createFilters(containerId, colors, countFn, category) {
    const container = document.getElementById(containerId);
    Object.keys(colors).forEach((name) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'filter-item';
      button.dataset.type = name;
      button.dataset.category = category;

      const swatch = document.createElement('span');
      swatch.className = 'filter-swatch';
      swatch.style.backgroundColor = colors[name];
      const label = document.createElement('span');
      label.textContent = name;
      const count = document.createElement('span');
      count.className = 'filter-count';
      count.textContent = countFn(name);
      button.append(swatch, label, count);
      button.addEventListener('click', () => toggleFilter(category, name));
      container.appendChild(button);
    });
  }

  createFilters('relation-filters', softRelationColors, countRelations, 'relation');
  createFilters('school-filters', softCategoryColors, countSchool, 'school');

  function resetFilter() {
    activeRelation = null;
    activeSchool = null;
    chart.setOption({ series: [{ data: nodes, links }] });
    document.querySelectorAll('.filter-item').forEach((item) => item.classList.remove('active'));
    document.getElementById('view-status').textContent = '全部诗人 · 全部关系';
  }

  function toggleFilter(category, name) {
    if (category === 'relation') {
      if (activeRelation === name) return resetFilter();
      activeRelation = name;
      activeSchool = null;
    } else {
      if (activeSchool === name) return resetFilter();
      activeSchool = name;
      activeRelation = null;
    }

    const matchingIds = new Set();
    const filteredLinks = links.map((link) => {
      const relationMatch = activeRelation && link.value === activeRelation;
      const schoolMatch = activeSchool && (
        poetsData.find((p) => p.id === link.source)?.category === activeSchool ||
        poetsData.find((p) => p.id === link.target)?.category === activeSchool
      );
      const isMatch = relationMatch || schoolMatch;
      if (isMatch) {
        matchingIds.add(link.source);
        matchingIds.add(link.target);
      }
      return {
        ...link,
        lineStyle: {
          ...link.lineStyle,
          opacity: isMatch ? 1 : .055,
          width: isMatch ? (link.value === '无交集' ? 2 : 3) : .5
        }
      };
    });

    const filteredNodes = nodes.map((node) => {
      const schoolNodeMatch = activeSchool && node.poet.category === activeSchool;
      const isMatch = activeRelation ? matchingIds.has(node.id) : schoolNodeMatch;
      return {
        ...node,
        itemStyle: { ...node.itemStyle, opacity: isMatch ? 1 : .13 },
        label: { ...node.label, opacity: isMatch ? 1 : .16 }
      };
    });

    chart.setOption({ series: [{ data: filteredNodes, links: filteredLinks }] });
    document.querySelectorAll('.filter-item').forEach((item) => {
      const selected = item.dataset.category === category && item.dataset.type === name;
      item.classList.toggle('active', selected);
    });
    document.getElementById('view-status').textContent =
      activeRelation ? `关系 · ${activeRelation}` : `流派 · ${activeSchool}`;
    closeMobileFilters();
  }

  function openDetail(poetId) {
    const poet = poetsData.find((item) => item.id === poetId);
    if (!poet) return;

    document.getElementById('detail-category').textContent = poet.category;
    document.getElementById('detail-name').textContent = poet.name;
    document.getElementById('detail-title').textContent = poet.title;
    document.getElementById('detail-lifespan').textContent = poet.lifespan;
    document.getElementById('detail-alias').textContent = poet.alias;
    document.getElementById('detail-primary').textContent = poet.primaryRelation;
    document.getElementById('detail-biography').textContent = poet.biography || poet.intro || '暂无生平简介。';

    const masterpieces = document.getElementById('detail-masterpieces');
    masterpieces.replaceChildren();
    (poet.masterpieces || []).forEach((title) => {
      const tag = document.createElement('span');
      tag.textContent = `《${title}》`;
      masterpieces.appendChild(tag);
    });
    if (!poet.masterpieces?.length) masterpieces.textContent = '暂无代表作信息';

    const poemList = document.getElementById('detail-poems');
    poemList.replaceChildren();
    (poet.poems || []).forEach((poem) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'poem-button';
      const name = document.createElement('span');
      name.textContent = `《${poem.title}》`;
      const arrow = document.createElement('span');
      arrow.textContent = '→';
      button.append(name, arrow);
      button.addEventListener('click', () => openSinglePoem(poem, poet.name));
      poemList.appendChild(button);
    });
    if (!poet.poems?.length) poemList.textContent = '暂无古诗全文';
    document.getElementById('poem-total').textContent = `${poet.poems?.length || 0} 首`;

    const panel = document.getElementById('detail-panel');
    panel.classList.add('show');
    panel.setAttribute('aria-hidden', 'false');
    document.getElementById('scrim').classList.add('show');
    document.body.style.overflow = 'hidden';
  }

  function closeDetail() {
    const panel = document.getElementById('detail-panel');
    panel.classList.remove('show');
    panel.setAttribute('aria-hidden', 'true');
    if (!document.getElementById('poem-modal').classList.contains('show')) {
      document.getElementById('scrim').classList.remove('show');
      document.body.style.overflow = '';
    }
  }

  function openRelation(source, target) {
    const relation = poemDetails[`${source}-${target}`] || poemDetails[`${target}-${source}`];
    if (!relation) return showToast('暂无这段关系的详细记录');
    populateModal({
      title: `${source} 与 ${target}`,
      tag: relation.relation,
      storyTitle: '交往故事',
      story: relation.story || '两位诗人在唐代诗坛留下了交游印记。',
      poems: relation.poems || []
    });
  }

  function openSinglePoem(poem, poetName) {
    populateModal({
      title: poem.title,
      tag: poetName,
      storyTitle: '创作背景',
      story: poem.background || '暂无创作背景介绍。',
      poems: [{ title: poem.title, author: poetName, content: poem.content }]
    });
  }

  function populateModal({ title, tag, storyTitle, story, poems }) {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-tag').textContent = tag;
    document.getElementById('story-title').textContent = storyTitle;
    document.getElementById('modal-story').textContent = story;
    document.getElementById('modal-poems-title').textContent = storyTitle === '创作背景' ? '诗词正文' : '相关诗词';
    const list = document.getElementById('modal-poems');
    list.replaceChildren();

    poems.forEach((poem) => {
      const article = document.createElement('article');
      article.className = 'modal-poem';
      const heading = document.createElement('h3');
      heading.textContent = `《${poem.title}》`;
      const author = document.createElement('p');
      author.className = 'poem-author';
      author.textContent = `唐 · ${poem.author || tag}`;
      const content = document.createElement('p');
      content.className = 'poem-text';
      content.textContent = poem.content;
      article.append(heading, author, content);
      if (poem.note) {
        const note = document.createElement('p');
        note.className = 'poem-note';
        note.textContent = poem.note;
        article.appendChild(note);
      }
      list.appendChild(article);
    });
    if (!poems.length) list.textContent = '暂无相关诗词记录';

    const modal = document.getElementById('poem-modal');
    modal.classList.add('show');
    modal.setAttribute('aria-hidden', 'false');
    document.getElementById('scrim').classList.remove('show');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    const modal = document.getElementById('poem-modal');
    modal.classList.remove('show');
    modal.setAttribute('aria-hidden', 'true');
    if (document.getElementById('detail-panel').classList.contains('show')) {
      document.getElementById('scrim').classList.add('show');
    } else {
      document.body.style.overflow = '';
    }
  }

  function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
  }

  function searchPoet(event) {
    event?.preventDefault();
    const keyword = document.getElementById('search-input').value.trim();
    if (!keyword) return showToast('请输入诗人姓名');
    const poet = poetsData.find((item) => item.name.includes(keyword) || item.alias.includes(keyword));
    if (!poet) return showToast(`没有找到“${keyword}”`);
    resetFilter();
    chart.dispatchAction({ type: 'highlight', seriesIndex: 0, name: poet.name });
    chart.dispatchAction({ type: 'showTip', seriesIndex: 0, name: poet.name });
    openDetail(poet.id);
  }

  function setZoom(delta) {
    const current = chart.getOption().series[0].zoom || 1;
    chart.setOption({ series: [{ zoom: Math.min(2.5, Math.max(.45, current + delta)) }] });
  }

  function openMobileFilters() {
    document.getElementById('filter-panel').classList.add('mobile-show');
    document.getElementById('scrim').classList.add('show');
    document.getElementById('mobile-filter-button').setAttribute('aria-expanded', 'true');
  }

  function closeMobileFilters() {
    document.getElementById('filter-panel').classList.remove('mobile-show');
    if (!document.getElementById('detail-panel').classList.contains('show')) {
      document.getElementById('scrim').classList.remove('show');
    }
    document.getElementById('mobile-filter-button').setAttribute('aria-expanded', 'false');
  }

  chart.on('click', (params) => {
    if (params.dataType === 'node') openDetail(params.data.id);
    if (params.dataType === 'edge') openRelation(params.data.source, params.data.target);
  });

  document.getElementById('search-form').addEventListener('submit', searchPoet);
  document.getElementById('clear-filter').addEventListener('click', resetFilter);
  document.getElementById('detail-close').addEventListener('click', closeDetail);
  document.getElementById('modal-close').addEventListener('click', closeModal);
  document.getElementById('poem-modal').addEventListener('click', (event) => {
    if (event.target.id === 'poem-modal') closeModal();
  });
  document.getElementById('scrim').addEventListener('click', () => {
    closeDetail();
    closeMobileFilters();
  });
  document.getElementById('zoom-in').addEventListener('click', () => setZoom(.16));
  document.getElementById('zoom-out').addEventListener('click', () => setZoom(-.16));
  document.getElementById('reset-view').addEventListener('click', () => {
    chart.setOption({ series: [{ zoom: .92, center: ['56%', '52%'] }] });
    resetFilter();
  });
  document.getElementById('mobile-filter-button').addEventListener('click', () => {
    const panel = document.getElementById('filter-panel');
    panel.classList.contains('mobile-show') ? closeMobileFilters() : openMobileFilters();
  });
  window.addEventListener('resize', () => chart.resize());
  window.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (document.getElementById('poem-modal').classList.contains('show')) closeModal();
    else if (document.getElementById('detail-panel').classList.contains('show')) closeDetail();
    else closeMobileFilters();
  });
})();
