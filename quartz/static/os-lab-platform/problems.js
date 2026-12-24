/* OS 上机考试复习题库 —— 11 道纯 C 编程题（按老师 2026-12-22 二次调整：必考=调度算法（含两个小题），Bonus=内存地址翻译）
 * 每题格式：starter(待补全) + solution(可编译参考) + tests(stdin/expected)
 * 编译: gcc -std=gnu11 -O2 -Wall -Wextra -pthread
 */
const PROBLEMS = [
  {
    id: "01", no: "01", title: "计算跨了几页", category: "内存·Bonus",
    tags: ["分页", "地址计算"], level: 1,
    brief: "给定区间 [start, end)，求它一共跨越多少个物理页。",
    statement: `<p>虚拟地址按 <code>PGSIZE</code> 切成页。给定半开区间 <code>[start, end)</code>，求这个区间落在几个不同的页里。</p>
      <p>约定：<code>start == end</code> 时区间为空，答案是 <code>0</code>；地址用十进制给出，可能不在页边界上。</p>`,
    params: [
      { name: "start", desc: "区间起点（含）" },
      { name: "end", desc: "区间终点（不含）" },
      { name: "pgsize", desc: "页大小，恒为 2 的幂" }
    ],
    requirements: `<ul><li>实现 <code>int pages_crossed(long long start, long long end, int pgsize)</code>。</li>
      <li>本函数就是一个纯算式，不需要循环，也不需要任何全局变量。</li>
      <li>注意返回类型是 <code>int</code>，但中间计算用 <code>long long</code> 防止溢出。</li></ul>`,
    io: { input: "一行三个整数：start end pgsize", output: "一个整数，答案" },
    header: `#include <stdio.h>\n\nint pages_crossed(long long start, long long end, int pgsize);`,
    hint: `起点所在页 = start / pgsize；终点最后一字节所在页 = (end-1) / pgsize。两者相减再加一。`,
    explanation: `<p>核心是「半开区间」：最后一个被覆盖的字节是 <code>end-1</code>，不是 <code>end</code>。所以 <code>end</code> 恰好落在页边界时不会多算一页。</p>
      <p>公式：<code>(end-1)/P - start/P + 1</code>，注意先判 <code>end &lt;= start</code> 返回 0，避免 <code>end-1</code> 下溢。</p>`,
    starter: `#include <stdio.h>\n\n/* 计算 [start, end) 跨越的页数；start==end 时返回 0 */\nint pages_crossed(long long start, long long end, int pgsize) {\n    /* TODO: 在这里实现 */\n    return 0;\n}\n\nint main(void) {\n    long long s, e;\n    int p;\n    if (scanf("%lld %lld %d", &s, &e, &p) != 3) return 0;\n    printf("%d\\n", pages_crossed(s, e, p));\n    return 0;\n}\n`,
    solution: `#include <stdio.h>\n\nint pages_crossed(long long start, long long end, int pgsize) {\n    if (end <= start) return 0;\n    return (int)((end - 1) / pgsize - start / pgsize + 1);\n}\n\nint main(void) {\n    long long s, e;\n    int p;\n    if (scanf("%lld %lld %d", &s, &e, &p) != 3) return 0;\n    printf("%d\\n", pages_crossed(s, e, p));\n    return 0;\n}\n`,
    tests: [
      { name: "样例 1 · 恰好一页", input: "0 4096 4096\n", expected: "1\n" },
      { name: "样例 2 · 跨两页", input: "1 4097 4096\n", expected: "2\n" },
      { name: "边界 · 起点贴尾", input: "4095 4096 4096\n", expected: "1\n" },
      { name: "边界 · 空区间", input: "7 7 4096\n", expected: "0\n" },
      { name: "隐藏 · 跨三页", input: "0 8193 4096\n", expected: "3\n", hidden: true }
    ]
  },

  {
    id: "02", no: "02", title: "查询三级页表", category: "内存·Bonus",
    tags: ["Sv39", "get_pte"], level: 3,
    brief: "模拟 Sv39 三级页表查表：任一级缺 V 位就返回 NULL。",
    statement: `<p>用三个长度为 512 的数组模拟 Sv39 的三级页表。输入先给出若干页表项赋值，再给一个查询 <code>(i2, i1, i0)</code>。</p>
      <p>页表项的 <strong>bit0 是 V（有效位）</strong>。查表规则：若第 2 级或第 1 级对应表项的 V=0，说明下一级不存在，返回 <code>NULL</code>；否则返回叶子 <code>l0[i0]</code> 的指针。</p>`,
    params: [
      { name: "l2, l1, l0", desc: "三级页表数组" },
      { name: "i2, i1, i0", desc: "三级索引" }
    ],
    requirements: `<ul><li>实现 <code>uint64_t *get_pte(uint64_t *l2, uint64_t *l1, uint64_t *l0, int i2, int i1, int i0)</code>。</li>
      <li>任一级 V 位为 0 → 返回 <code>NULL</code>。</li>
      <li>叶子即使值为 0，只要存在就返回它的地址（调用方会打印 0）。</li></ul>`,
    io: { input: "第一行 m；接着 m 行 level idx pte(十六进制)；最后一行 i2 i1 i0", output: "叶子 PTE 的十六进制值（无 0x），或 NULL" },
    header: `#include <stdint.h>\n/* bit0 = PTE_V */\nuint64_t *get_pte(uint64_t *l2, uint64_t *l1, uint64_t *l0,\n                  int i2, int i1, int i0);`,
    hint: `先判断 (l2[i2] & 1)，再判断 (l1[i1] & 1)，都通过才 return &l0[i0]。`,
    explanation: `<p>这就是 Lab3 / Lab5 里 <code>get_pte</code> 的纯 C 版本。真实代码里页表项存的是<strong>物理页号</strong>，访问下一级要 <code>(PPN &lt;&lt; 12) + PA2VA</code> 换成虚拟地址；本题把这一层省略了，只考「逐级判 V」的控制流。</p>
      <p>常见错误：只检查最后一级。中间层不存在时直接读 <code>l0[i0]</code> 会读到未初始化的值，判题必挂。</p>`,
    starter: `#include <stdio.h>\n#include <stdlib.h>\n#include <stdint.h>\n\n/* 任一级 V=0 返回 NULL，否则返回叶子项指针 */\nuint64_t *get_pte(uint64_t *l2, uint64_t *l1, uint64_t *l0,\n                  int i2, int i1, int i0) {\n    /* TODO: 在这里实现 */\n    return NULL;\n}\n\nint main(void) {\n    uint64_t *l2 = calloc(512, 8), *l1 = calloc(512, 8), *l0 = calloc(512, 8);\n    int m, i, level, idx;\n    uint64_t val;\n    if (scanf("%d", &m) != 1) return 0;\n    for (i = 0; i < m; i++) {\n        scanf("%d %d %llx", &level, &idx, (unsigned long long *)&val);\n        if (level == 2) l2[idx] = val;\n        else if (level == 1) l1[idx] = val;\n        else l0[idx] = val;\n    }\n    int a, b, c;\n    scanf("%d %d %d", &a, &b, &c);\n    uint64_t *p = get_pte(l2, l1, l0, a, b, c);\n    if (!p) printf("NULL\\n");\n    else printf("%llx\\n", (unsigned long long)*p);\n    return 0;\n}\n`,
    solution: `#include <stdio.h>\n#include <stdlib.h>\n#include <stdint.h>\n\nuint64_t *get_pte(uint64_t *l2, uint64_t *l1, uint64_t *l0,\n                  int i2, int i1, int i0) {\n    if (!(l2[i2] & 1)) return NULL;\n    if (!(l1[i1] & 1)) return NULL;\n    return &l0[i0];\n}\n\nint main(void) {\n    uint64_t *l2 = calloc(512, 8), *l1 = calloc(512, 8), *l0 = calloc(512, 8);\n    int m, i, level, idx;\n    uint64_t val;\n    if (scanf("%d", &m) != 1) return 0;\n    for (i = 0; i < m; i++) {\n        scanf("%d %d %llx", &level, &idx, (unsigned long long *)&val);\n        if (level == 2) l2[idx] = val;\n        else if (level == 1) l1[idx] = val;\n        else l0[idx] = val;\n    }\n    int a, b, c;\n    scanf("%d %d %d", &a, &b, &c);\n    uint64_t *p = get_pte(l2, l1, l0, a, b, c);\n    if (!p) printf("NULL\\n");\n    else printf("%llx\\n", (unsigned long long)*p);\n    return 0;\n}\n`,
    tests: [
      { name: "样例 1 · 三级齐全", input: "3\n2 1 1\n1 2 1\n0 3 123\n1 2 3\n", expected: "123\n" },
      { name: "样例 2 · 二级缺失", input: "2\n2 1 1\n0 3 123\n1 5 3\n", expected: "NULL\n" },
      { name: "边界 · 一级缺失", input: "2\n2 1 1\n1 2 1\n5 2 3\n", expected: "NULL\n" },
      { name: "隐藏 · 叶子为 0 也算存在", input: "2\n2 1 1\n1 2 1\n1 2 3\n", expected: "0\n", hidden: true }
    ]
  },

  {
    id: "03", no: "03", title: "建立单级映射", category: "内存·Bonus",
    tags: ["页表", "create_mapping"], level: 2,
    brief: "把连续虚页映射到连续物理页，写出每个 PTE。",
    statement: `<p>单级页表中，一个页表项的格式是 <code>PTE = (ppn &lt;&lt; 12) | perm</code>，其中 <code>ppn</code> 是物理页号，<code>perm</code> 是权限位。</p>
      <p>给定起始虚页号、起始物理页号、连续页数和权限，把对应的页表项填好并按顺序输出（十六进制，小写，无 <code>0x</code>）。</p>`,
    params: [
      { name: "vpn_start", desc: "起始虚页号" },
      { name: "ppn_start", desc: "起始物理页号" },
      { name: "count", desc: "连续页数" },
      { name: "perm", desc: "权限位" }
    ],
    requirements: `<ul><li>实现 <code>void create_mapping(uint64_t *pt, int vpn_start, int ppn_start, int count, int perm)</code>。</li>
      <li>物理页号要左移 12 位再或上权限。</li>
      <li>不要动 <code>[vpn_start, vpn_start+count)</code> 之外的表项。</li></ul>`,
    io: { input: "一行四个整数：vpn_start ppn_start count perm", output: "每行一个 PTE 的十六进制值" },
    header: `#include <stdint.h>\nvoid create_mapping(uint64_t *pt, int vpn_start, int ppn_start,\n                    int count, int perm);`,
    hint: `第 i 项：pt[vpn_start + i] = ((uint64_t)(ppn_start + i) << 12) | perm;`,
    explanation: `<p>这是 <code>create_mapping</code> 的「叶子层」部分。完整版还要逐级建中间页表，并且<strong>中间层只置 V</strong>、不置 R/W/X；叶子层才带完整权限。</p>
      <p>另一个必考细节：RISC-V 规定 <code>W=1</code> 时 <code>R</code> 必须为 1，所以用户栈权限是 <code>V|R|W|U = 0xb</code>，漏了 R 会触发 Store page fault。</p>`,
    starter: `#include <stdio.h>\n#include <stdint.h>\n\n/* 填 count 个连续 PTE：PTE = (ppn << 12) | perm */\nvoid create_mapping(uint64_t *pt, int vpn_start, int ppn_start,\n                    int count, int perm) {\n    /* TODO: 在这里实现 */\n}\n\nint main(void) {\n    uint64_t pt[64] = {0};\n    int v, p, c, perm, i;\n    if (scanf("%d %d %d %d", &v, &p, &c, &perm) != 4) return 0;\n    create_mapping(pt, v, p, c, perm);\n    for (i = 0; i < c; i++)\n        printf("%llx\\n", (unsigned long long)pt[v + i]);\n    return 0;\n}\n`,
    solution: `#include <stdio.h>\n#include <stdint.h>\n\nvoid create_mapping(uint64_t *pt, int vpn_start, int ppn_start,\n                    int count, int perm) {\n    for (int i = 0; i < count; i++) {\n        uint64_t ppn = (uint64_t)(ppn_start + i);\n        pt[vpn_start + i] = (ppn << 12) | (uint64_t)perm;\n    }\n}\n\nint main(void) {\n    uint64_t pt[64] = {0};\n    int v, p, c, perm, i;\n    if (scanf("%d %d %d %d", &v, &p, &c, &perm) != 4) return 0;\n    create_mapping(pt, v, p, c, perm);\n    for (i = 0; i < c; i++)\n        printf("%llx\\n", (unsigned long long)pt[v + i]);\n    return 0;\n}\n`,
    tests: [
      { name: "样例 1", input: "1 5 3 7\n", expected: "5007\n6007\n7007\n" },
      { name: "样例 2 · 用户栈权限", input: "0 0 1 11\n", expected: "b\n" },
      { name: "边界 · 单页", input: "2 10 2 11\n", expected: "a00b\nb00b\n" },
      { name: "隐藏 · count 为 0", input: "0 0 0 7\n", expected: "", hidden: true }
    ]
  },

  {
    id: "04", no: "04", title: "检查整段内存能否读取", category: "内存·Bonus",
    tags: ["权限", "PTE"], level: 2,
    brief: "逐页检查 V 位和所需权限，找出第一个不合格的页。",
    statement: `<p>有一段连续内存，每页对应一个页表项 <code>pte[i]</code>（十六进制输入）。要检查整段是否都能以 <code>perm</code> 权限访问。</p>
      <p>要求<strong>每一页</strong>都满足：V 位（bit0）为 1，且 <code>(pte &amp; perm) == perm</code>。全部通过输出 <code>OK</code>；否则输出第一个不合格页的下标（从 0 开始）。</p>`,
    params: [
      { name: "pte[]", desc: "页表项数组" },
      { name: "n", desc: "页数" },
      { name: "perm", desc: "需要的权限位，R=2 / W=4 / X=8" }
    ],
    requirements: `<ul><li>实现 <code>int check_range(uint64_t *pte, int n, int perm)</code>。</li>
      <li>全部合格返回 <code>-1</code>，否则返回第一个失败的页下标。</li>
      <li>别只检查第一页或最后一页——这是自动判分最爱设的坑。</li></ul>`,
    io: { input: "第一行 n perm；接着一行 n 个十六进制 PTE", output: "OK 或第一个失败页下标" },
    header: `#include <stdint.h>\n/* 全部合格返回 -1，否则返回第一个失败页的下标 */\nint check_range(uint64_t *pte, int n, int perm);`,
    hint: `if (!(pte[i] & 1) || (pte[i] & perm) != perm) return i;`,
    explanation: `<p>这题直接对应手册里「用户栈权限 V|R|W|U，R 不能省」那一条。给 <code>perm=2</code>（R）时，<code>0x5</code>（V|W）会失败，因为缺 R 位。</p>
      <p>另一个常见坑：用 <code>(pte &amp; perm)</code> 是否为真来判断。当 <code>perm</code> 有多位时，必须判「是否全包含」，即 <code>== perm</code>。</p>`,
    starter: `#include <stdio.h>\n#include <stdint.h>\n\n/* 全部合格返回 -1，否则返回第一个失败页的下标 */\nint check_range(uint64_t *pte, int n, int perm) {\n    /* TODO: 在这里实现 */\n    return -1;\n}\n\nint main(void) {\n    uint64_t pte[32];\n    int n, perm, i;\n    if (scanf("%d %d", &n, &perm) != 2) return 0;\n    for (i = 0; i < n; i++) scanf("%llx", (unsigned long long *)&pte[i]);\n    int r = check_range(pte, n, perm);\n    if (r < 0) printf("OK\\n"); else printf("%d\\n", r);\n    return 0;\n}\n`,
    solution: `#include <stdio.h>\n#include <stdint.h>\n\nint check_range(uint64_t *pte, int n, int perm) {\n    for (int i = 0; i < n; i++) {\n        if (!(pte[i] & 1ULL)) return i;\n        if ((pte[i] & (uint64_t)perm) != (uint64_t)perm) return i;\n    }\n    return -1;\n}\n\nint main(void) {\n    uint64_t pte[32];\n    int n, perm, i;\n    if (scanf("%d %d", &n, &perm) != 2) return 0;\n    for (i = 0; i < n; i++) scanf("%llx", (unsigned long long *)&pte[i]);\n    int r = check_range(pte, n, perm);\n    if (r < 0) printf("OK\\n"); else printf("%d\\n", r);\n    return 0;\n}\n`,
    tests: [
      { name: "样例 1 · 全部合格", input: "3 2\n7 7 7\n", expected: "OK\n" },
      { name: "样例 2 · 中间缺 R", input: "3 2\n7 5 7\n", expected: "1\n" },
      { name: "边界 · 首页无 V", input: "3 2\n0 7 7\n", expected: "0\n" },
      { name: "边界 · 要求 W", input: "2 4\n3 7\n", expected: "0\n" },
      { name: "隐藏 · 多位权限", input: "2 6\n7 6\n", expected: "1\n", hidden: true }
    ]
  },

  {
    id: "05", no: "05", title: "模拟 do_timer + schedule", category: "调度·必考",
    tags: ["调度", "时间片", "必考"], level: 3,
    brief: "按 counter 选最大者，全 0 时按 priority 重置后重选。",
    statement: `<p>模拟 Lab2 的调度器。输入 <code>n</code> 个进程，下标即 pid，<code>pid=0</code> 是 idle 不参与竞争。每个进程给出 <code>priority / counter / state</code>，<code>state=1</code> 表示可运行。</p>
      <p>每次时钟中断调用 <code>do_timer()</code>：</p>
      <ul><li>若当前是 idle 或 counter 已为 0 → 立即 <code>schedule()</code></li>
      <li>否则 counter--；减到 0 时 <code>schedule()</code></li></ul>
      <p><code>schedule()</code> 选中新进程后打印它的 pid（后跟一个空格）。规则：只选 state=1 且跳过 pid=0；counter <strong>严格大于</strong> 当前最大才替换（平局保留小 pid）；若所有可运行进程 counter 都是 0，按 priority 重置后<strong>回到循环开头重选</strong>。</p>`,
    params: [
      { name: "task[]", desc: "进程数组，下标即 pid" },
      { name: "current", desc: "当前运行的 pid" },
      { name: "ticks", desc: "时钟中断次数" }
    ],
    requirements: `<ul><li>实现 <code>int schedule(void)</code> 和 <code>void do_timer(void)</code>。</li>
      <li>循环必须从 <code>i=1</code> 开始，跳过 idle。</li>
      <li>用 <code>&gt;</code> 不要用 <code>&gt;=</code>，否则平局时选中大 pid，序列会翻转。</li>
      <li>重置后要重新选，不能重置完直接返回。</li></ul>`,
    io: { input: "第一行 n ticks；接着 n 行 priority counter state（pid 从 0 开始）", output: "每次调度选中的 pid，空格分隔，最后换行" },
    header: `#define MAXN 8\ntypedef struct { int pid, priority, counter, state; } task_t;\nstatic task_t task[MAXN];\nstatic int n, current;\n\nint schedule(void);\nvoid do_timer(void);`,
    hint: `for (round=0; round<2; round++) { 找 max counter；找到就切；没找到就全体 counter=priority; }`,
    explanation: `<p>手册里 <code>schedule</code> 的四个采分点，本题全覆盖：</p>
      <ol><li>跳过 idle（<code>i=1</code> 起）</li>
      <li>严格 <code>&gt;</code>，平局保留编号小的，输出才 deterministic</li>
      <li>全 0 才重置，且重置后回到循环开头重选</li>
      <li>current==idle 或 counter==0 都要立刻 schedule，否则空转</li></ol>
      <p>这是最像上机题的一道，建议默写到不看答案能编译通过为止。想对齐 Lab2 真实内核写法（<code>task_t *task[MAXN]</code>、<code>current</code> 为指针、用 <code>-&gt;</code> 访问成员），见手册 §1.1「指针版」。</p>`,
    starter: `#include <stdio.h>\n#define MAXN 8\n\ntypedef struct { int pid, priority, counter, state; } task_t;\nstatic task_t task[MAXN];\nstatic int n, current;\n\n/* 选中下一个进程：打印 pid 并返回 */\nint schedule(void) {\n    /* TODO: 在这里实现 */\n    return current;\n}\n\nvoid do_timer(void) {\n    if (current == 0 || task[current].counter == 0) { schedule(); return; }\n    task[current].counter--;\n    if (task[current].counter == 0) schedule();\n}\n\nint main(void) {\n    int ticks, i;\n    if (scanf("%d %d", &n, &ticks) != 2) return 0;\n    for (i = 0; i < n; i++)\n        scanf("%d %d %d %d", &task[i].pid, &task[i].priority,\n              &task[i].counter, &task[i].state);\n    current = 0;\n    for (i = 0; i < ticks; i++) do_timer();\n    printf("\\n");\n    return 0;\n}\n`,
    solution: `#include <stdio.h>\n#define MAXN 8\n\ntypedef struct { int pid, priority, counter, state; } task_t;\nstatic task_t task[MAXN];\nstatic int n, current;\n\nint schedule(void) {\n    for (int round = 0; round < 2; round++) {\n        int next = -1, max = 0;\n        for (int i = 1; i < n; i++) {\n            if (task[i].state == 1 && task[i].counter > max) {\n                max = task[i].counter;\n                next = i;\n            }\n        }\n        if (next != -1) {\n            current = next;\n            printf("%d ", task[current].pid);\n            return current;\n        }\n        for (int i = 1; i < n; i++)\n            if (task[i].state == 1) task[i].counter = task[i].priority;\n    }\n    return current;\n}\n\nvoid do_timer(void) {\n    if (current == 0 || task[current].counter == 0) { schedule(); return; }\n    task[current].counter--;\n    if (task[current].counter == 0) schedule();\n}\n\nint main(void) {\n    int ticks, i;\n    if (scanf("%d %d", &n, &ticks) != 2) return 0;\n    for (i = 0; i < n; i++)\n        scanf("%d %d %d %d", &task[i].pid, &task[i].priority,\n              &task[i].counter, &task[i].state);\n    current = 0;\n    for (i = 0; i < ticks; i++) do_timer();\n    printf("\\n");\n    return 0;\n}\n`,
    tests: [
      { name: "样例 1 · 含重置轮", input: "4 8\n0 0 0 0\n1 2 2 1\n2 1 1 1\n3 3 3 1\n", expected: "3 1 2 3\n" },
      { name: "样例 2 · 单进程", input: "2 3\n0 0 0 0\n1 5 1 1\n", expected: "1 1\n" },
      { name: "边界 · 平局取小 pid", input: "3 1\n0 0 0 0\n1 4 2 1\n2 4 2 1\n", expected: "1\n" },
      { name: "隐藏 · 跳过不可运行", input: "3 2\n0 0 0 0\n1 9 9 0\n2 2 2 1\n", expected: "2\n", hidden: true }
    ]
  },

  {
    id: "06", no: "06", title: "FCFS / SJF 等待时间", category: "调度·必考",
    tags: ["调度", "FCFS", "SJF"], level: 2,
    brief: "非抢占调度下，算所有进程的等待时间总和。",
    statement: `<p>给定 <code>n</code> 个进程的到达时间 <code>at</code> 和服务时间 <code>bt</code>，分别用 <strong>FCFS</strong>（先来先服务）和 <strong>SJF</strong>（短作业优先，非抢占）调度，输出各自的<strong>等待时间总和</strong>。</p>
      <p>两者都是非抢占的：进程一旦上 CPU 就跑到结束。SJF 在已到达的进程里挑 <code>bt</code> 最小的；平局按进程下标小的优先。</p>`,
    params: [
      { name: "at", desc: "到达时间" },
      { name: "bt", desc: "服务时间" },
      { name: "n", desc: "进程数" }
    ],
    requirements: `<ul><li>实现 <code>int fcfs_wait(proc_t p[], int n)</code> 和 <code>int sjf_wait(proc_t p[], int n)</code>。</li>
      <li>函数内部会重置 <code>done</code> 标记，保证两次调用互不干扰。</li>
      <li>若当前没有已到达的进程，时间要跳到最早到达时刻（CPU 空闲）。</li></ul>`,
    io: { input: "第一行 n；接着 n 行 at bt", output: "一行两个整数：FCFS 总等待时间 SJF 总等待时间" },
    header: `typedef struct { int at, bt, done, fin; } proc_t;\n\nint fcfs_wait(proc_t p[], int n);\nint sjf_wait(proc_t p[], int n);`,
    hint: `等待时间 = 开始执行时刻 - 到达时间；用变量 t 累计当前时刻。`,
    explanation: `<p>这类题的通用套路：维护当前时刻 <code>t</code>，每次从「已到达且未执行」的进程里按策略挑一个，累计 <code>t - at</code> 到等待时间，然后 <code>t += bt</code>。</p>
      <p>别忘 CPU 空闲的情况：若没有进程到达，<code>t</code> 要跳到最早的 <code>at</code>，否则会算出错误的等待时间。</p>`,
    starter: `#include <stdio.h>\n#define MAXN 32\ntypedef struct { int at, bt, done, fin; } proc_t;\n\n/* 返回所有进程等待时间之和 */\nint fcfs_wait(proc_t p[], int n) {\n    /* TODO */\n    return 0;\n}\n\nint sjf_wait(proc_t p[], int n) {\n    /* TODO */\n    return 0;\n}\n\nint main(void) {\n    proc_t p[MAXN];\n    int n, i;\n    if (scanf("%d", &n) != 1) return 0;\n    for (i = 0; i < n; i++) scanf("%d %d", &p[i].at, &p[i].bt);\n    printf("%d %d\\n", fcfs_wait(p, n), sjf_wait(p, n));\n    return 0;\n}\n`,
    solution: `#include <stdio.h>\n#define MAXN 32\ntypedef struct { int at, bt, done, fin; } proc_t;\n\nint fcfs_wait(proc_t p[], int n) {\n    for (int i = 0; i < n; i++) p[i].done = 0;\n    int t = 0, wait = 0;\n    for (int k = 0; k < n; k++) {\n        int best = -1;\n        for (int i = 0; i < n; i++)\n            if (!p[i].done && p[i].at <= t) { best = i; break; }\n        if (best == -1) {\n            for (int i = 0; i < n; i++)\n                if (!p[i].done && (best == -1 || p[i].at < p[best].at)) best = i;\n            t = p[best].at;\n        }\n        wait += t - p[best].at;\n        t += p[best].bt;\n        p[best].done = 1;\n    }\n    return wait;\n}\n\nint sjf_wait(proc_t p[], int n) {\n    for (int i = 0; i < n; i++) p[i].done = 0;\n    int t = 0, wait = 0;\n    for (int k = 0; k < n; k++) {\n        int best = -1;\n        for (int i = 0; i < n; i++) {\n            if (p[i].done || p[i].at > t) continue;\n            if (best == -1 || p[i].bt < p[best].bt ||\n                (p[i].bt == p[best].bt && i < best)) best = i;\n        }\n        if (best == -1) {\n            int earliest = -1;\n            for (int i = 0; i < n; i++)\n                if (!p[i].done && (earliest == -1 || p[i].at < p[earliest].at)) earliest = i;\n            t = p[earliest].at;\n            /* 跳到最早到达时刻后，按 SJF 重新挑最短的 */\n            for (int i = 0; i < n; i++) {\n                if (p[i].done || p[i].at > t) continue;\n                if (best == -1 || p[i].bt < p[best].bt ||\n                    (p[i].bt == p[best].bt && i < best)) best = i;\n            }\n        }\n        wait += t - p[best].at;\n        t += p[best].bt;\n        p[best].done = 1;\n    }\n    return wait;\n}\n\nint main(void) {\n    proc_t p[MAXN];\n    int n, i;\n    if (scanf("%d", &n) != 1) return 0;\n    for (i = 0; i < n; i++) scanf("%d %d", &p[i].at, &p[i].bt);\n    printf("%d %d\\n", fcfs_wait(p, n), sjf_wait(p, n));\n    return 0;\n}\n`,
    tests: [
      { name: "样例 1", input: "3\n0 5\n1 3\n2 2\n", expected: "10 9\n" },
      { name: "样例 2 · 同时到达", input: "2\n0 4\n0 2\n", expected: "4 2\n" },
      { name: "边界 · CPU 空闲", input: "2\n5 3\n5 1\n", expected: "3 1\n" },
      { name: "隐藏 · 单进程", input: "1\n0 7\n", expected: "0 0\n", hidden: true }
    ]
  },

  {
    id: "07", no: "07", title: "RR 时间片轮转", category: "调度·必考",
    tags: ["调度", "RR"], level: 2,
    brief: "输出 RR 调度下每次上 CPU 的进程 pid。",
    statement: `<p>实现时间片轮转（Round Robin）调度。所有进程按输入顺序入队，每次从队头取出一个进程，让它运行 <code>min(剩余时间, q)</code> 这么长时间，并输出它的 pid。</p>
      <p>若剩余时间大于 0，重新入队尾；否则不再入队。队列空时结束。</p>`,
    params: [
      { name: "pid", desc: "进程号" },
      { name: "remain", desc: "剩余服务时间" },
      { name: "q", desc: "时间片" }
    ],
    requirements: `<ul><li>实现 <code>void rr(proc_t p[], int n, int q)</code>，逐个打印 pid（空格分隔）。</li>
      <li>时间片用完但进程没结束，必须<strong>重新入队尾</strong>。</li>
      <li>已结束的进程不要再入队。</li></ul>`,
    io: { input: "第一行 n q；接着 n 行 pid remain", output: "每次上 CPU 的 pid，空格分隔，最后换行" },
    header: `typedef struct { int pid, remain; } proc_t;\nvoid rr(proc_t p[], int n, int q);`,
    hint: `用数组当队列：head/tail 两个下标，入队 queue[tail++]=i，出队 i=queue[head++]。`,
    explanation: `<p>RR 是最容易写错的调度题，坑集中在两点：</p>
      <ul><li>用完整服务时间而不是 <code>min(remain, q)</code> 来扣减，导致最后一次输出次数不对。</li>
      <li>队列用固定数组时，重新入队会让 tail 增长超过 n——本题用简单数组队列即可（每个进程最多入队 <code>ceil(remain/q)</code> 次，把数组开大些就行）。</li></ul>`,
    starter: `#include <stdio.h>\n#define MAXN 32\ntypedef struct { int pid, remain; } proc_t;\n\n/* 逐个打印上 CPU 的 pid */\nvoid rr(proc_t p[], int n, int q) {\n    /* TODO: 在这里实现 */\n}\n\nint main(void) {\n    proc_t p[MAXN];\n    int n, q, i;\n    if (scanf("%d %d", &n, &q) != 2) return 0;\n    for (i = 0; i < n; i++) scanf("%d %d", &p[i].pid, &p[i].remain);\n    rr(p, n, q);\n    printf("\\n");\n    return 0;\n}\n`,
    solution: `#include <stdio.h>\n#define MAXN 32\ntypedef struct { int pid, remain; } proc_t;\n\nvoid rr(proc_t p[], int n, int q) {\n    int queue[MAXN * 16], head = 0, tail = 0;\n    for (int i = 0; i < n; i++) queue[tail++] = i;\n    while (head < tail) {\n        int i = queue[head++];\n        int run = p[i].remain < q ? p[i].remain : q;\n        p[i].remain -= run;\n        printf("%d ", p[i].pid);\n        if (p[i].remain > 0) queue[tail++] = i;\n    }\n}\n\nint main(void) {\n    proc_t p[MAXN];\n    int n, q, i;\n    if (scanf("%d %d", &n, &q) != 2) return 0;\n    for (i = 0; i < n; i++) scanf("%d %d", &p[i].pid, &p[i].remain);\n    rr(p, n, q);\n    printf("\\n");\n    return 0;\n}\n`,
    tests: [
      { name: "样例 1", input: "2 2\n1 5\n2 3\n", expected: "1 2 1 2 1\n" },
      { name: "样例 2 · 时间片 1", input: "3 1\n1 2\n2 1\n3 1\n", expected: "1 2 3 1\n" },
      { name: "边界 · 一片跑完", input: "2 5\n1 3\n2 2\n", expected: "1 2\n" },
      { name: "隐藏 · 单进程", input: "1 2\n7 5\n", expected: "7 7 7\n", hidden: true }
    ]
  },



  {
    id: "08", no: "08", title: "分页地址转换", category: "内存·Bonus",
    tags: ["分页", "地址转换"], level: 1,
    brief: "用页表把虚拟地址翻译成物理地址。",
    statement: `<p>给定页大小 <code>PGSIZE</code> 和若干页表项（虚页号 <code>vpn</code> → 物理页号 <code>ppn</code>），把虚拟地址 <code>va</code> 翻译成物理地址。</p>
      <p>公式：<code>vpn = va / PGSIZE</code>，<code>offset = va % PGSIZE</code>，<code>pa = ppn * PGSIZE + offset</code>。若 <code>vpn</code> 不在页表中，输出 <code>FAULT</code>。</p>`,
    params: [
      { name: "vpn[], ppn[]", desc: "页表映射" },
      { name: "va", desc: "待转换的虚拟地址" },
      { name: "ps", desc: "页大小" }
    ],
    requirements: `<ul><li>实现 <code>void translate(int vpn[], int ppn[], int n, int ps, int va)</code>。</li>
      <li>找到映射就打印物理地址（十进制），否则打印 <code>FAULT</code>。</li>
      <li>页内偏移要保留，别只输出页号。</li></ul>`,
    io: { input: "第一行 ps n；接着 n 行 vpn ppn；最后一行 va", output: "物理地址或 FAULT" },
    header: `/* vpn[] 与 ppn[] 一一对应，长度 n */\nvoid translate(int vpn[], int ppn[], int n, int ps, int va);`,
    hint: `先算页内偏移 off = va % ps，再查表得到 ppn，最后 pa = ppn*ps + off。`,
    explanation: `<p>这是分页最基础的一环。Sv39 里 VPN 三段是从虚地址里按位截出来的（<code>(va&gt;&gt;30)&amp;0x1ff</code> 等），页内偏移是低 12 位；本题用除法和取模做了等价简化。</p>
      <p>常见错误：把 <code>ppn</code> 当物理地址直接输出，忘了乘页大小再加偏移。</p>`,
    starter: `#include <stdio.h>\n\n/* 找到映射打印物理地址，否则打印 FAULT */\nvoid translate(int vpn[], int ppn[], int n, int ps, int va) {\n    /* TODO: 在这里实现 */\n}\n\nint main(void) {\n    int ps, n, i, va;\n    if (scanf("%d %d", &ps, &n) != 2) return 0;\n    int vpn[64], ppn[64];\n    for (i = 0; i < n; i++) scanf("%d %d", &vpn[i], &ppn[i]);\n    scanf("%d", &va);\n    translate(vpn, ppn, n, ps, va);\n    return 0;\n}\n`,
    solution: `#include <stdio.h>\n\nvoid translate(int vpn[], int ppn[], int n, int ps, int va) {\n    int v = va / ps, off = va % ps;\n    for (int i = 0; i < n; i++) {\n        if (vpn[i] == v) {\n            printf("%d\\n", ppn[i] * ps + off);\n            return;\n        }\n    }\n    printf("FAULT\\n");\n}\n\nint main(void) {\n    int ps, n, i, va;\n    if (scanf("%d %d", &ps, &n) != 2) return 0;\n    int vpn[64], ppn[64];\n    for (i = 0; i < n; i++) scanf("%d %d", &vpn[i], &ppn[i]);\n    scanf("%d", &va);\n    translate(vpn, ppn, n, ps, va);\n    return 0;\n}\n`,
    tests: [
      { name: "样例 1", input: "4096 2\n0 5\n1 7\n4097\n", expected: "28673\n" },
      { name: "样例 2 · 未映射", input: "4096 2\n0 5\n1 7\n20000\n", expected: "FAULT\n" },
      { name: "边界 · 偏移为 0", input: "4096 1\n2 9\n8192\n", expected: "36864\n" },
      { name: "隐藏 · 小页", input: "1024 1\n3 4\n3500\n", expected: "4524\n", hidden: true }
    ]
  },

  {
    id: "09",
    no: "09",
    title: "HRRN 高响应比优先",
    category: "调度·必考",
    tags: [
      "调度",
      "HRRN",
      "响应比"
    ],
    level: 3,
    brief: "每次在已到达进程中选响应比最高的，输出等待时间总和。",
    statement: "<p>高响应比优先（HRRN）是<strong>非抢占</strong>算法。每次要选下一个上 CPU 的进程时，在所有已到达且未完成的进程中计算响应比：</p>\n      <p style=\"text-align:center\">响应比 = (等待时间 + 服务时间) / 服务时间</p>\n      <p>选响应比最高的；平局按进程下标小的优先。若当前没有已到达的进程，时钟跳到最早到达时刻。</p>\n      <p>输出所有进程等待时间之和（等待时间 = 开始执行时刻 - 到达时间）。</p>",
    params: [
      {
        name: "at",
        desc: "到达时间"
      },
      {
        name: "bt",
        desc: "服务时间"
      },
      {
        name: "n",
        desc: "进程数"
      }
    ],
    requirements: "<ul><li>实现 <code>int hrrn_wait(proc_t p[], int n)</code>。</li>\n      <li>响应比用 <code>double</code> 比较，不能用整数除法。</li>\n      <li>CPU 空闲时（没有已到达进程）要跳到最早 <code>at</code>。</li></ul>",
    io: {
      input: "第一行 n；接着 n 行 at bt",
      output: "一个整数：HRRN 总等待时间"
    },
    header: "typedef struct { int at, bt, done; } proc_t;\nint hrrn_wait(proc_t p[], int n);",
    hint: "等待 = t - at；每次选 (t-at+bt)/bt 最大的。",
    explanation: "<p>HRRN 是 FCFS 和 SJF 的折中：老进程等待时间长，响应比自然高，不会被饿死；短进程服务时间短，响应比也高。所以它既照顾老进程又照顾短作业。</p>\n      <p>和 SJF 的唯一区别就是「挑哪个」：SJF 挑 <code>bt</code> 最小，HRRN 挑 <code>(t-at+bt)/bt</code> 最大。其余主循环（维护 <code>t</code>、跳空闲、累计等待）完全一样。</p>",
    starter: "#include <stdio.h>\n#define MAXN 32\ntypedef struct { int at, bt, done; } proc_t;\n\n/* 返回 HRRN 下所有进程等待时间之和 */\nint hrrn_wait(proc_t p[], int n) {\n    /* TODO: 在这里实现 */\n    return 0;\n}\n\nint main(void) {\n    proc_t p[MAXN];\n    int n, i;\n    if (scanf(\"%d\", &n) != 1) return 0;\n    for (i = 0; i < n; i++) scanf(\"%d %d\", &p[i].at, &p[i].bt);\n    printf(\"%d\\n\", hrrn_wait(p, n));\n    return 0;\n}\n",
    solution: "#include <stdio.h>\n#define MAXN 32\ntypedef struct { int at, bt, done; } proc_t;\n\nint hrrn_wait(proc_t p[], int n) {\n    for (int i = 0; i < n; i++) p[i].done = 0;\n    int t = 0, wait = 0;\n    for (int k = 0; k < n; k++) {\n        int best = -1;\n        double best_r = -1;\n        for (int i = 0; i < n; i++) {\n            if (p[i].done || p[i].at > t) continue;\n            double r = (double)(t - p[i].at + p[i].bt) / p[i].bt;\n            if (r > best_r) { best_r = r; best = i; }\n        }\n        if (best == -1) {\n            for (int i = 0; i < n; i++)\n                if (!p[i].done && (best == -1 || p[i].at < p[best].at)) best = i;\n            t = p[best].at;\n            double best_r2 = -1;\n            for (int i = 0; i < n; i++) {\n                if (p[i].done || p[i].at > t) continue;\n                double r = (double)(t - p[i].at + p[i].bt) / p[i].bt;\n                if (r > best_r2) { best_r2 = r; best = i; }\n            }\n        }\n        wait += t - p[best].at;\n        t += p[best].bt;\n        p[best].done = 1;\n    }\n    return wait;\n}\n\nint main(void) {\n    proc_t p[MAXN];\n    int n, i;\n    if (scanf(\"%d\", &n) != 1) return 0;\n    for (i = 0; i < n; i++) scanf(\"%d %d\", &p[i].at, &p[i].bt);\n    printf(\"%d\\n\", hrrn_wait(p, n));\n    return 0;\n}\n",
    tests: [
      {
        name: "样例 1",
        input: "3\n0 5\n1 3\n2 2\n",
        expected: "9\n"
      },
      {
        name: "样例 2 · 同时到达按响应比",
        input: "3\n0 5\n0 3\n0 2\n",
        expected: "12\n"
      },
      {
        name: "边界 · CPU 空闲",
        input: "2\n5 3\n5 1\n",
        expected: "3\n"
      },
      {
        name: "隐藏 · 长作业先到",
        input: "2\n0 10\n1 2\n",
        expected: "9\n",
        hidden: true
      }
    ]
  },

  {
    id: "10",
    no: "10",
    title: "SRTF 最短剩余时间优先",
    category: "调度·必考",
    tags: [
      "调度",
      "SRTF",
      "抢占"
    ],
    level: 4,
    brief: "抢占式 SJF：每个进程到达时可能抢占当前进程。",
    statement: "<p>最短剩余时间优先（SRTF）是 <strong>SJF 的抢占版</strong>。每当有新进程到达时，比较它的剩余服务时间和当前正在跑进程的剩余时间：若新进程更短，则抢占。</p>\n      <p>用事件驱动模拟：每次只推进到「当前进程跑完」或「下一个进程到达」中较早的那个时刻。</p>\n      <p>输出所有进程完成时间之和。</p>",
    params: [
      {
        name: "pid",
        desc: "进程号"
      },
      {
        name: "at",
        desc: "到达时间"
      },
      {
        name: "bt",
        desc: "服务时间"
      }
    ],
    requirements: "<ul><li>实现 <code>int srtf_finish_sum(proc_t p[], int n)</code>。</li>\n      <li>每次推进到下一个事件（当前跑完 or 新到达），不要逐 tick 模拟。</li>\n      <li>被抢占的进程保留剩余时间，下次继续跑。</li></ul>",
    io: {
      input: "第一行 n；接着 n 行 pid at bt",
      output: "一个整数：所有进程完成时间之和"
    },
    header: "typedef struct { int pid, at, bt, remain, finish; } proc_t;\nint srtf_finish_sum(proc_t p[], int n);",
    hint: "事件 = min(当前跑完时刻, 下一个到达时刻)。在到达点检查是否抢占。",
    explanation: "<p>SRTF 的核心是「事件驱动」而不是「逐 tick 模拟」，否则时间大会超时。两个关键时间点：</p>\n      <ul><li>当前进程剩余时间 <code>remain</code> → 它会在 <code>now + remain</code> 跑完</li>\n      <li>下一个未到达进程的 <code>at</code> → 它会在那时到达</li></ul>\n      <p>取两者较小值推进。如果在到达点停下，检查新进程剩余时间是否比当前进程短，是则抢占。</p>",
    starter: "#include <stdio.h>\n#define MAXN 32\ntypedef struct { int pid, at, bt, remain, finish; } proc_t;\n\n/* 返回所有进程完成时间之和 */\nint srtf_finish_sum(proc_t p[], int n) {\n    /* TODO: 在这里实现 */\n    return 0;\n}\n\nint main(void) {\n    proc_t p[MAXN];\n    int n, i;\n    if (scanf(\"%d\", &n) != 1) return 0;\n    for (i = 0; i < n; i++) scanf(\"%d %d %d\", &p[i].pid, &p[i].at, &p[i].bt);\n    printf(\"%d\\n\", srtf_finish_sum(p, n));\n    return 0;\n}\n",
    solution: "#include <stdio.h>\n#define MAXN 32\ntypedef struct { int pid, at, bt, remain, finish, done; } proc_t;\n\nint srtf_finish_sum(proc_t p[], int n) {\n    for (int i = 0; i < n; i++) { p[i].remain = p[i].bt; p[i].done = 0; }\n    int now = p[0].at;\n    for (int i = 1; i < n; i++) if (p[i].at < now) now = p[i].at;\n    int finished = 0, cur = -1;\n    while (finished < n) {\n        int best = -1;\n        for (int i = 0; i < n; i++) {\n            if (p[i].done || p[i].at > now) continue;\n            if (best == -1 || p[i].remain < p[best].remain) best = i;\n        }\n        if (best == -1) {\n            int next = -1;\n            for (int i = 0; i < n; i++)\n                if (!p[i].done && (next == -1 || p[i].at < p[next].at)) next = i;\n            now = p[next].at;\n            continue;\n        }\n        cur = best;\n        int next_event = now + p[cur].remain;\n        for (int i = 0; i < n; i++) {\n            if (p[i].done || p[i].at <= now) continue;\n            if (p[i].at < next_event) next_event = p[i].at;\n        }\n        int elapsed = next_event - now;\n        p[cur].remain -= elapsed;\n        now = next_event;\n        if (p[cur].remain == 0) {\n            p[cur].finish = now;\n            p[cur].done = 1;\n            finished++;\n        }\n    }\n    int sum = 0;\n    for (int i = 0; i < n; i++) sum += p[i].finish;\n    return sum;\n}\n\nint main(void) {\n    proc_t p[MAXN];\n    int n, i;\n    if (scanf(\"%d\", &n) != 1) return 0;\n    for (i = 0; i < n; i++) scanf(\"%d %d %d\", &p[i].pid, &p[i].at, &p[i].bt);\n    printf(\"%d\\n\", srtf_finish_sum(p, n));\n    return 0;\n}\n",
    tests: [
      {
        name: "样例 1 · 经典抢占",
        input: "3\n1 0 8\n2 1 4\n3 2 2\n",
        expected: "25\n"
      },
      {
        name: "样例 2 · 无抢占=FCFS",
        input: "3\n1 0 5\n2 5 3\n3 8 2\n",
        expected: "23\n"
      },
      {
        name: "边界 · 单进程",
        input: "1\n1 0 7\n",
        expected: "7\n"
      },
      {
        name: "隐藏 · 多轮抢占",
        input: "3\n1 0 10\n2 1 1\n3 2 1\n",
        expected: "17\n",
        hidden: true
      }
    ]
  },

  {
    id: "11",
    no: "11",
    title: "周转时间与带权周转",
    category: "调度·必考",
    tags: [
      "调度",
      "周转时间",
      "FCFS"
    ],
    level: 2,
    brief: "算 FCFS 下平均周转时间和平均带权周转时间。",
    statement: "<p>给定 <code>n</code> 个进程的到达时间 <code>at</code> 和服务时间 <code>bt</code>，用 FCFS 调度（非抢占，按到达顺序），输出：</p>\n      <ul><li>平均周转时间 = (完成时间 - 到达时间) 之和 / n</li>\n      <li>平均带权周转时间 = ((完成时间 - 到达时间) / 服务时间) 之和 / n</li></ul>\n      <p>结果保留两位小数。</p>",
    params: [
      {
        name: "at",
        desc: "到达时间"
      },
      {
        name: "bt",
        desc: "服务时间"
      }
    ],
    requirements: "<ul><li>实现 <code>void fcfs_turnaround(proc_t p[], int n, double *avg_tat, double *avg_wtat)</code>。</li>\n      <li>带权周转用 <code>double</code>，不能用整数除法。</li>\n      <li>按到达时间升序调度，平局按输入顺序。</li></ul>",
    io: {
      input: "第一行 n；接着 n 行 at bt",
      output: "两个浮点数（空格分隔，两位小数）"
    },
    header: "typedef struct { int at, bt, fin; } proc_t;\nvoid fcfs_turnaround(proc_t p[], int n, double *avg_tat, double *avg_wtat);",
    hint: "完成时间 = max(当前时刻, 到达时间) + 服务时间。",
    explanation: "<p>周转时间 = 完成 - 到达；带权周转 = 周转 / 服务。两者是考试最常考的统计指标。</p>\n      <p>FCFS 里关键是处理 CPU 空闲：若上一个进程完成时刻早于下一个进程到达时刻，时钟要跳到下一个到达时刻，否则完成时间会算错。</p>",
    starter: "#include <stdio.h>\n#define MAXN 32\ntypedef struct { int at, bt, fin; } proc_t;\n\n/* 通过指针返回两个平均值 */\nvoid fcfs_turnaround(proc_t p[], int n, double *avg_tat, double *avg_wtat) {\n    /* TODO: 在这里实现 */\n    *avg_tat = 0; *avg_wtat = 0;\n}\n\nint main(void) {\n    proc_t p[MAXN];\n    int n, i;\n    if (scanf(\"%d\", &n) != 1) return 0;\n    for (i = 0; i < n; i++) scanf(\"%d %d\", &p[i].at, &p[i].bt);\n    double a, b;\n    fcfs_turnaround(p, n, &a, &b);\n    printf(\"%.2f %.2f\\n\", a, b);\n    return 0;\n}\n",
    solution: "#include <stdio.h>\n#define MAXN 32\ntypedef struct { int at, bt, fin; } proc_t;\n\nvoid fcfs_turnaround(proc_t p[], int n, double *avg_tat, double *avg_wtat) {\n    int order[MAXN];\n    for (int i = 0; i < n; i++) order[i] = i;\n    for (int i = 0; i < n - 1; i++)\n        for (int j = i + 1; j < n; j++)\n            if (p[order[j]].at < p[order[i]].at) {\n                int t = order[i]; order[i] = order[j]; order[j] = t;\n            }\n    int now = 0;\n    double sum_tat = 0, sum_wtat = 0;\n    for (int k = 0; k < n; k++) {\n        int i = order[k];\n        if (p[i].at > now) now = p[i].at;\n        p[i].fin = now + p[i].bt;\n        int tat = p[i].fin - p[i].at;\n        sum_tat += tat;\n        sum_wtat += (double)tat / p[i].bt;\n        now = p[i].fin;\n    }\n    *avg_tat = sum_tat / n;\n    *avg_wtat = sum_wtat / n;\n}\n\nint main(void) {\n    proc_t p[MAXN];\n    int n, i;\n    if (scanf(\"%d\", &n) != 1) return 0;\n    for (i = 0; i < n; i++) scanf(\"%d %d\", &p[i].at, &p[i].bt);\n    double a, b;\n    fcfs_turnaround(p, n, &a, &b);\n    printf(\"%.2f %.2f\\n\", a, b);\n    return 0;\n}\n",
    tests: [
      {
        name: "样例 1",
        input: "3\n0 5\n1 3\n2 2\n",
        expected: "6.67 2.44\n"
      },
      {
        name: "样例 2 · CPU 空闲",
        input: "2\n5 3\n5 1\n",
        expected: "3.50 2.50\n"
      },
      {
        name: "边界 · 单进程",
        input: "1\n0 7\n",
        expected: "7.00 1.00\n"
      },
      {
        name: "隐藏 · 全部同时到达",
        input: "3\n0 4\n0 3\n0 2\n",
        expected: "6.67 2.61\n",
        hidden: true
      }
    ]
  }

];

if (typeof module !== "undefined") module.exports = PROBLEMS;
