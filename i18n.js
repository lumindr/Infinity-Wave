(() => {
  'use strict';

  const languages = Object.freeze([
    { code: 'ko', label: '한국어' },
    { code: 'en', label: 'English' },
    { code: 'ja', label: '日本語' },
    { code: 'zh', label: '中文' },
  ].map(Object.freeze));

  // Keep all four translations together so additions cannot silently omit a language.
  // Columns: key, English, Korean, Japanese, Simplified Chinese.
  const entries = [
    ['back', 'Back', '뒤로 가기', '戻る', '返回'],
    ['on', 'ON', '켜짐', 'オン', '开启'],
    ['off', 'OFF', '꺼짐', 'オフ', '关闭'],
    ['coins', '{count} coins', '{count} 코인', '{count} コイン', '{count} 金币'],
    ['balance', 'Coins: {count}', '보유 코인: {count}', '所持コイン: {count}', '持有金币：{count}'],
    ['coinsLabel', 'Coins', '보유 코인', '所持コイン', '金币'],
    ['owned', 'OWNED', '보유 중', '所持済み', '已拥有'],
    ['icon', 'Icon', '아이콘', 'アイコン', '图标'],
    ['iconNumber', 'ICON {number}', '아이콘 {number}', 'アイコン {number}', '图标 {number}'],
    ['main', 'Primary', '메인', 'メイン', '主色'],
    ['secondary', 'Secondary', '보조', 'サブ', '副色'],
    ['trail', 'Trail', '트레일', '軌跡', '轨迹'],
    ['color', 'Color', '색상', 'カラー', '颜色'],
    ['skin', 'Skin', '스킨', 'スキン', '皮肤'],
    ['settings', 'Settings', '설정', '設定', '设置'],
    ['achievements', 'Achievements', '업적', '実績', '成就'],
    ['customize', 'Customize', '커스터마이징', 'カスタマイズ', '自定义'],
    ['home', 'Home', '메인 메뉴', 'メインメニュー', '主菜单'],
    ['restart', 'Restart', '다시 시작', 'リスタート', '重新开始'],
    ['resume', 'Resume', '계속하기', '再開', '继续'],
    ['score', 'Score', '현재 기록', 'スコア', '本次成绩'],
    ['highscore', 'Highscore', '최고 기록', 'ハイスコア', '最高纪录'],
    ['pause', 'Pause', '일시정지', '一時停止', '暂停'],
    ['gameOver', 'Game Over', '게임 오버', 'ゲームオーバー', '游戏结束'],
    ['newBest', 'New Best', '최고 기록 갱신', '自己ベスト更新', '新纪录'],
    ['noclip', 'Noclip', '노클립', 'ノークリップ', '穿墙'],
    ['noclipOn', 'Noclip enabled', '노클립 활성화', 'ノークリップ有効', '穿墙已开启'],
    ['noclipOff', 'Noclip disabled', '노클립 비활성화', 'ノークリップ無効', '穿墙已关闭'],
    ['fullscreenEnter', 'Enter fullscreen', '전체 화면 켜기', '全画面表示にする', '进入全屏'],
    ['fullscreenExit', 'Exit fullscreen', '전체 화면 종료', '全画面表示を終了', '退出全屏'],
    ['endless', 'Endless', '무한 모드', 'エンドレス', '无尽模式'],
    ['normalMode', 'Normal', '일반 모드', 'ノーマル', '普通模式'],
    ['hardMode', 'Hard', '하드 모드', 'ハード', '困难模式'],
    ['modeSelect', 'Select game mode', '게임 모드 선택', 'ゲームモード選択', '选择游戏模式'],
    ['hardDescription', 'Mini wave · fixed 4x speed', '미니 웨이브 · 4배속 고정', 'ミニウェーブ · 4倍速固定', '迷你波形 · 固定4倍速'],
    ['start', 'Start', '시작', 'スタート', '开始'],
    ['startNow', 'Start!', '시작!', 'スタート！', '开始！'],
    ['startHint', 'Press Space to start', 'Space를 눌러 시작', 'Spaceでスタート', '按Space开始'],
    ['tagline', 'How far can you go?', '어디까지 갈 수 있을까?', 'どこまで進める？', '你能走多远？'],
    ['gameCanvas', 'Endless wave game', '무한 웨이브 게임 화면', 'エンドレスウェーブのゲーム画面', '无尽波形游戏画面'],
    ['categories', 'Customization categories', '커스터마이징 분류', 'カスタマイズのカテゴリー', '自定义分类'],
    ['colorTargets', 'Icon color channel', '아이콘 색상 영역', 'アイコンの配色部位', '图标配色区域'],
    ['colorPalette', '{target} color palette', '{target} 색상 팔레트', '{target}のカラーパレット', '{target}调色板'],
    ['items', 'Items to buy and equip', '구매 및 장착 아이템', '購入・装備アイテム', '购买与装备物品'],
    ['collectorReward', 'Collector achievement reward', '수집가 업적 보상', 'コレクター実績報酬', '收藏家成就奖励'],
    ['collectorHint', 'Claim the Collector achievement reward to equip this icon.', '수집가 업적 보상을 수령하면 장착할 수 있습니다.', 'コレクターの実績報酬を受け取ると装備できます。', '领取收藏家成就奖励后即可装备此图标。'],
    ['insufficientCoins', 'Not enough coins.', '코인이 부족합니다.', 'コインが足りません。', '金币不足。'],
    ['previewInsufficient', 'Preview · Not enough coins.', '미리보기 · 코인이 부족합니다.', 'プレビュー · コインが足りません。', '预览 · 金币不足。'],
    ['limitedIcon', 'Limited ICON #18', '한정 아이콘 #18', '限定アイコン #18', '限定图标 #18'],
    ['claimed', 'Claimed', '수령 완료', '受取済み', '已领取'],
    ['claim', 'Claim', '수령', '受け取る', '领取'],
    ['inProgress', 'In progress', '진행 중', '進行中', '进行中'],
    ['unlocked', 'Unlocked', '달성', '達成', '已达成'],
    ['achievementUnlocked', 'Achievement unlocked', '업적 달성', '実績解除', '成就已解锁'],
    ['achievementProgress', '{name} progress', '{name} 진행도', '{name}の進捗', '{name}进度'],
    ['totalProgress', 'Overall achievement progress', '전체 업적 달성 진행도', '実績全体の達成状況', '成就总进度'],
    ['achievementList', 'Achievement list', '업적 목록', '実績一覧', '成就列表'],
    ['completed', 'completed', '달성', '達成', '已达成'],
    ['deathUnit', ' deaths', '회', '回', '次'],
    ['iconUnit', ' icons', '종', '種', '种'],
    ['distanceCondition', 'Reach {count}m', '{count}m 달성', '{count}mに到達', '达到{count}m'],
    ['firstDeathCondition', 'Die for the first time', '첫 사망', '初めて倒される', '首次死亡'],
    ['deathsCondition', 'Die {count} times in total', '누적 {count}번 사망', '累計{count}回倒される', '累计死亡{count}次'],
    ['speedCondition', 'Travel 500m continuously at 4x speed', '4배속 상태로 연속 500m 이동', '4倍速のまま連続500m進む', '以4倍速连续移动500m'],
    ['collectorCondition', 'Collect all {count} regular icons', '모든 일반 아이콘 {count}종 수집', '通常アイコン全{count}種を集める', '收集全部{count}种普通图标'],
    ['coinClaimed', 'Received {count} coins.', '{count} 코인을 받았습니다.', '{count}コインを受け取りました。', '已获得{count}金币。'],
    ['iconClaimed', 'Received limited ICON #18. Equip it in Customize.', '한정 아이콘 #18을 받았습니다. 커스터마이징에서 장착할 수 있습니다.', '限定アイコン #18を獲得しました。カスタマイズで装備できます。', '已获得限定图标 #18，可在自定义中装备。'],
    ['claimFailed', 'Could not save. Please claim the reward again.', '저장하지 못했습니다. 보상을 다시 수령해 주세요.', '保存できませんでした。もう一度報酬を受け取ってください。', '保存失败，请重新领取奖励。'],
    ['controls', 'Controls', '조작', '操作', '操作'],
    ['sound', 'Audio', '소리', 'サウンド', '声音'],
    ['display', 'Display', '화면', '画面', '显示'],
    ['language', 'Language', '언어', '言語', '语言'],
    ['languageHelp', 'Applied instantly and saved automatically.', '즉시 적용되며 자동으로 저장됩니다.', 'すぐに反映され、自動保存されます。', '立即生效并自动保存。'],
    ['riseKeys', 'Rise controls', '상승 조작키', '上昇キー', '上升按键'],
    ['riseHelp', 'Hold any assigned key to rise.', '등록한 키를 누르고 있는 동안 상승합니다.', '登録したキーを押している間、上昇します。', '按住任意已设置的按键即可上升。'],
    ['addKey', '＋ Add key', '＋ 키 추가', '＋ キー追加', '＋ 添加按键'],
    ['changeKey', 'Change', '변경', '変更', '更改'],
    ['removeKey', 'Remove {key} key', '{key} 키 삭제', '{key}キーを削除', '删除{key}键'],
    ['noKeys', 'No controls assigned.', '등록된 조작키가 없습니다.', 'キーが登録されていません。', '尚未设置操作按键。'],
    ['restartDelay', 'Restart Delay', '리스타트 딜레이', 'リスタート待機', '重启延迟'],
    ['restartDelayHelp', 'Wait 1 second after death before restarting.', '사망 후 1초 동안 재시작을 기다립니다.', '倒されてから1秒後にリスタートできます。', '死亡后等待1秒才能重新开始。'],
    ['resumeCountdown', 'Resume Countdown', '재개 카운트다운', '再開カウントダウン', '恢复倒计时'],
    ['resumeCountdownHelp', 'Show 3 → 2 → 1 before resuming.', '재개 전 3 → 2 → 1을 표시합니다.', '再開前に3 → 2 → 1を表示します。', '恢复前显示3 → 2 → 1倒计时。'],
    ['musicVolume', 'Music volume', '배경음악 음량', '音楽の音量', '音乐音量'],
    ['sfxVolume', 'Sound effects volume', '효과음 음량', '効果音の音量', '音效音量'],
    ['frameLimit', 'Frame limit', '프레임 제한', 'フレーム上限', '帧率上限'],
    ['unlimited', 'Unlimited', '제한 없음', '無制限', '无限制'],
    ['showFps', 'Show FPS', 'FPS 표시', 'FPS表示', '显示FPS'],
    ['showCps', 'Show CPS', 'CPS 표시', 'CPS表示', '显示CPS'],
    ['cpsHelp', 'Current / Total / Peak', '현재 / 누적 / 최대', '現在 / 合計 / 最大', '当前 / 总计 / 峰值'],
    ['showHitbox', 'Show hitboxes', '히트박스 표시', '当たり判定表示', '显示碰撞箱'],
    ['hitboxHelp', 'Player and obstacle collision areas', '플레이어와 장애물 충돌 영역', 'プレイヤーと障害物の当たり判定', '玩家与障碍物的碰撞范围'],
    ['decorations', 'Visual effects', '장식 효과', 'ビジュアル効果', '视觉效果'],
    ['decorationsHelp', 'Background, trail and particles', '배경·궤적·파티클 시각 효과', '背景・軌跡・パーティクル', '背景、轨迹与粒子效果'],
    ['resetSettings', 'Reset settings', '설정 초기화', '設定をリセット', '重置设置'],
    ['resetHelp', 'Records and customization are kept.', '기록과 커스터마이징은 유지됩니다.', '記録とカスタマイズは保持されます。', '保留纪录与自定义内容。'],
    ['pressKey', 'Press a key · ESC to cancel', '키를 누르세요 · ESC 취소', 'キーを押してください · ESCでキャンセル', '请按键 · ESC取消'],
    ['tabReserved', 'TAB is reserved for pause.', 'TAB은 일시정지 키입니다.', 'TABは一時停止用のキーです。', 'TAB为暂停专用键。'],
    ['invalidKey', 'This key cannot be assigned.', '이 키는 등록할 수 없습니다.', 'このキーは登録できません。', '无法设置此按键。'],
    ['duplicateKey', 'Key already assigned.', '이미 등록된 키입니다.', 'すでに登録されているキーです。', '此按键已设置。'],
    ['color.red', 'Red', '빨강', 'レッド', '红色'],
    ['color.orange', 'Orange', '주황', 'オレンジ', '橙色'],
    ['color.yellow', 'Yellow', '노랑', 'イエロー', '黄色'],
    ['color.green', 'Green', '초록', 'グリーン', '绿色'],
    ['color.mint', 'Mint', '민트', 'ミント', '薄荷色'],
    ['color.blue', 'Blue', '파랑', 'ブルー', '蓝色'],
    ['color.purple', 'Purple', '보라', 'パープル', '紫色'],
    ['color.pink', 'Pink', '분홍', 'ピンク', '粉色'],
    ['color.gray', 'Grayscale', '무채색', 'モノクロ', '灰阶'],
    ['colorName', '{family} {number}', '{family} {number}', '{family} {number}', '{family} {number}'],
    ['achievement.first-flight', 'First Flight', '첫 비행', '初飛行', '初次飞行'],
    ['achievement.beginner', 'Beginner', '입문자', '初心者', '新手'],
    ['achievement.challenger', 'Challenger', '도전자', '挑戦者', '挑战者'],
    ['achievement.wave-master', 'Wave Master', '웨이브 마스터', 'ウェーブマスター', '波形大师'],
    ['achievement.expert', 'Expert', '전문가', '達人', '专家'],
    ['achievement.beyond-infinity', 'Beyond Infinity', '무한을 넘어서', '無限の彼方', '超越无限'],
    ['achievement.legendary', 'Legendary', '전설', '伝説', '传奇'],
    ['achievement.impossible', 'Impossible', '불가능에 도전', '不可能への挑戦', '挑战不可能'],
    ['achievement.first-death', 'First Death', '첫 사망', '最初の敗北', '初次死亡'],
    ['achievement.never-give-up', 'Never Give Up', '절대 포기하지 않아', '諦めない', '永不放弃'],
    ['achievement.determination', 'Determination', '굳은 의지', '決意', '坚定意志'],
    ['achievement.immortal-spirit', 'Immortal Spirit', '불굴의 영혼', '不屈の魂', '不灭之魂'],
    ['achievement.speed-demon', 'Speed Demon', '속도의 악마', 'スピードデーモン', '速度狂魔'],
    ['achievement.collector', 'Collector', '수집가', 'コレクター', '收藏家'],
  ];

  const columns = { en: 1, ko: 2, ja: 3, zh: 4 };
  const messages = Object.freeze(Object.fromEntries(Object.entries(columns).map(([code, column]) => [
    code, Object.freeze(Object.fromEntries(entries.map(row => [row[0], row[column]]))),
  ])));

  function resolveLanguage(value) {
    if (typeof value !== 'string') return null;
    const code = value.trim().toLowerCase().split(/[-_]/)[0];
    return Object.hasOwn(messages, code) ? code : null;
  }

  function detectLanguage() {
    const browser = typeof navigator === 'undefined' ? null : navigator;
    return resolveLanguage(browser?.languages?.[0] || browser?.language) || 'en';
  }

  function translate(language, key, params = {}) {
    const catalog = messages[resolveLanguage(language) || 'en'];
    const text = Object.hasOwn(catalog, key) ? catalog[key]
      : Object.hasOwn(messages.en, key) ? messages.en[key] : String(key);
    return text.replace(/\{(\w+)\}/g, (placeholder, name) => params?.[name] == null ? placeholder : String(params[name]));
  }

  window.InfinityWaveI18n = Object.freeze({ languages, messages, resolveLanguage, detectLanguage, translate });
})();
