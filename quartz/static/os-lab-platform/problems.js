/* OS 上机考试复习题库 —— 18 道纯 C 编程题
 * 每题格式：starter(待补全) + solution(可编译参考) + tests(stdin/expected)
 * 编译: gcc -std=gnu11 -O2 -Wall -Wextra -pthread
 */
const PROBLEMS = [
  {
    id: "eq01", no: "01", title: "计算跨了几页", category: "内存",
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
    id: "eq02", no: "02", title: "分配连续空闲页", category: "内存",
    tags: ["分配器", "首次适应"], level: 2,
    brief: "在一串页框状态里找第一段连续 k 个空闲页。",
    statement: `<p>有 <code>n</code> 个页框，用一个由 <code>'0'/'1'</code> 组成的字符串表示状态：<code>'1'</code> 表示空闲，<code>'0'</code> 表示已占用。</p>
      <p>实现首次适应（first-fit）：返回<strong>最靠前</strong>的、连续 <code>k</code> 个空闲页的起始下标；找不到返回 <code>-1</code>。</p>`,
    params: [
      { name: "free_page[]", desc: "长度 n，元素 1=空闲、0=占用" },
      { name: "n", desc: "页框总数" },
      { name: "k", desc: "需要的连续页数" }
    ],
    requirements: `<ul><li>实现 <code>int alloc_contig(const int *free_page, int n, int k)</code>。</li>
      <li>扫描时注意边界：跑到 <code>i + k &lt;= n</code> 就够了，别越界。</li>
      <li>找到就立刻返回，保证是最靠前的起点。</li></ul>`,
    io: { input: "第一行 n k；第二行长度 n 的 01 字符串", output: "起始下标或 -1" },
    header: `/* free_page[i] == 1 表示第 i 页空闲 */\nint alloc_contig(const int *free_page, int n, int k);`,
    hint: `双重循环：外层枚举起点 i，内层检查 free_page[i..i+k-1] 是否全为 1。`,
    explanation: `<p>这是伙伴系统/连续分配题的简化版。真正的内核分配器会在空闲链表或 buddy 的 <code>free_list[order]</code> 上找，但「从低地址往高地址找第一段满足条件的」这个思路是一样的。</p>
      <p>高频翻车点：循环上界写成 <code>i &lt; n</code> 然后在内层读 <code>free_page[i+k-1]</code>，当 <code>i</code> 接近 <code>n</code> 时越界。</p>`,
    starter: `#include <stdio.h>\n\n/* 返回连续 k 个空闲页的起始下标，找不到返回 -1 */\nint alloc_contig(const int *free_page, int n, int k) {\n    /* TODO: 在这里实现 */\n    return -1;\n}\n\nint main(void) {\n    int n, k, i;\n    if (scanf("%d %d", &n, &k) != 2) return 0;\n    int free_page[64];\n    char s[128];\n    scanf("%s", s);\n    for (i = 0; i < n; i++) free_page[i] = s[i] - '0';\n    printf("%d\\n", alloc_contig(free_page, n, k));\n    return 0;\n}\n`,
    solution: `#include <stdio.h>\n\nint alloc_contig(const int *free_page, int n, int k) {\n    if (k <= 0) return 0;\n    for (int i = 0; i + k <= n; i++) {\n        int ok = 1;\n        for (int j = 0; j < k; j++) {\n            if (!free_page[i + j]) { ok = 0; break; }\n        }\n        if (ok) return i;\n    }\n    return -1;\n}\n\nint main(void) {\n    int n, k, i;\n    if (scanf("%d %d", &n, &k) != 2) return 0;\n    int free_page[64];\n    char s[128];\n    scanf("%s", s);\n    for (i = 0; i < n; i++) free_page[i] = s[i] - '0';\n    printf("%d\\n", alloc_contig(free_page, n, k));\n    return 0;\n}\n`,
    tests: [
      { name: "样例 1", input: "6 3\n111111\n", expected: "0\n" },
      { name: "样例 2", input: "6 3\n101110\n", expected: "2\n" },
      { name: "边界 · 不够连续", input: "6 3\n101010\n", expected: "-1\n" },
      { name: "边界 · 全占用", input: "6 1\n000000\n", expected: "-1\n" },
      { name: "隐藏 · 整段分配", input: "6 6\n111111\n", expected: "0\n", hidden: true }
    ]
  },

  {
    id: "eq03", no: "03", title: "查询三级页表", category: "内存",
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
    id: "eq04", no: "04", title: "建立单级映射", category: "内存",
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
    id: "eq05", no: "05", title: "检查整段内存能否读取", category: "内存",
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
    id: "eq06", no: "06", title: "插入和查找虚拟内存区间", category: "内存",
    tags: ["VMA", "链表", "高频"], level: 4,
    brief: "按起点有序插入 VMA 区间，再按地址查找所属区间。",
    statement: `<p>进程的虚存空间由若干个<strong>互不重叠</strong>的区间（VMA）组成，按起点 <code>lo</code> 从小到大排成双向链表。<code>[lo, hi)</code> 是半开区间。</p>
      <p>实现两个函数：</p>
      <ul><li><code>insert(&amp;head, x)</code>：调用者已准备好节点 <code>x</code>（尚未入链），你负责把它插进链表。<code>x-&gt;prev</code> / <code>x-&gt;next</code> 可用来暂存前后邻居。成功返回 1，失败返回 0 且<strong>不能改链表</strong>。</li>
      <li><code>find_area(head, addr)</code>：返回包含 <code>addr</code> 的节点，即满足 <code>lo &lt;= addr &amp;&amp; addr &lt; hi</code>；找不到返回 <code>NULL</code>。</li></ul>
      <p>失败条件：空参数、<code>lo &lt; 0</code>、<code>hi &gt; LIMIT</code>、<code>lo &gt;= hi</code>、与已有区间重叠。<strong>相邻不算重叠</strong>：<code>[0,10)</code> 和 <code>[10,20)</code> 可以同时存在。</p>`,
    params: [
      { name: "head", desc: "链表头指针的地址（插入可能改头）" },
      { name: "x", desc: "待插入节点，区间 [x->lo, x->hi)" },
      { name: "addr", desc: "查找的目标地址" }
    ],
    requirements: `<ul><li>链表始终按 <code>lo</code> 升序。</li>
      <li>插入失败时返回 0 且不修改链表（调用方会 free 掉 x）。</li>
      <li>相邻区间保留为两段，不要合并。</li>
      <li><code>find_area</code> 找不到返回 <code>NULL</code>，别返回头节点兜底。</li></ul>`,
    io: { input: "多行的操作：I lo hi（插入）/ F addr（查找）/ P（打印链表）", output: "I→true/false；F→lo hi 或 NULL；P→每行一个 lo hi" },
    header: `#define LIMIT 100\ntypedef struct vma {\n    int lo, hi;\n    struct vma *prev, *next;\n} vma_t;\n\nint insert(vma_t **head, vma_t *x);\nvma_t *find_area(vma_t *h, int addr);`,
    hint: `先遍历找到第一个 lo >= x->lo 的节点 cur，prev 是它前一个。检查 prev->hi > x->lo 或 x->hi > cur->lo 则重叠。`,
    explanation: `<p>这是上机题里最典型的「VMA 链表管理」。三个采分点：</p>
      <ol><li><strong>半开区间</strong>：重叠判定是 <code>prev-&gt;hi &gt; x-&gt;lo</code> 和 <code>x-&gt;hi &gt; cur-&gt;lo</code>，用 <code>&gt;</code> 而不是 <code>&gt;=</code>，相邻才算合法。</li>
      <li><strong>改头要传二级指针</strong>：新节点可能排第一，必须 <code>*head = x</code>。</li>
      <li><strong>失败不改链</strong>：先完成所有检查再挂链，不要边找边改。</li></ol>
      <p><code>find_area</code> 很短，但别忘 <code>addr &lt; hi</code> 这一半——只判 <code>lo &lt;= addr</code> 会把区间后面的地址也算进来。</p>`,
    starter: `#include <stdio.h>\n#include <stdlib.h>\n\n#define LIMIT 100\n\ntypedef struct vma {\n    int lo, hi;\n    struct vma *prev, *next;\n} vma_t;\n\n/* 按 lo 升序插入，区间不可重叠（相邻允许）；失败返回 0 且不改链表 */\nint insert(vma_t **head, vma_t *x) {\n    /* TODO: 用 x->prev / x->next 暂存前后邻居 */\n    return 0;\n}\n\n/* 返回包含 addr 的节点（lo <= addr < hi），找不到返回 NULL */\nvma_t *find_area(vma_t *h, int addr) {\n    /* TODO: 在这里实现 */\n    return NULL;\n}\n\nint main(void) {\n    vma_t *head = NULL;\n    char op;\n    while (scanf(" %c", &op) == 1) {\n        if (op == 'I') {\n            int lo, hi;\n            scanf("%d %d", &lo, &hi);\n            vma_t *x = (vma_t *)calloc(1, sizeof(vma_t));\n            x->lo = lo; x->hi = hi;\n            if (!insert(&head, x)) { free(x); printf("false\\n"); }\n            else printf("true\\n");\n        } else if (op == 'F') {\n            int a; scanf("%d", &a);\n            vma_t *r = find_area(head, a);\n            if (r) printf("%d %d\\n", r->lo, r->hi);\n            else printf("NULL\\n");\n        } else if (op == 'P') {\n            for (vma_t *p = head; p; p = p->next)\n                printf("%d %d\\n", p->lo, p->hi);\n        }\n    }\n    return 0;\n}\n`,
    solution: `#include <stdio.h>\n#include <stdlib.h>\n\n#define LIMIT 100\n\ntypedef struct vma {\n    int lo, hi;\n    struct vma *prev, *next;\n} vma_t;\n\nint insert(vma_t **head, vma_t *x) {\n    if (!head || !x) return 0;\n    if (x->lo < 0 || x->hi > LIMIT || x->lo >= x->hi) return 0;\n\n    vma_t *prev = NULL, *cur = *head;\n    while (cur && cur->lo < x->lo) { prev = cur; cur = cur->next; }\n\n    if (prev && x->lo < prev->hi) return 0;\n    if (cur && x->hi > cur->lo) return 0;\n\n    x->prev = prev;\n    x->next = cur;\n    if (prev) prev->next = x; else *head = x;\n    if (cur) cur->prev = x;\n    return 1;\n}\n\nvma_t *find_area(vma_t *h, int addr) {\n    for (vma_t *p = h; p; p = p->next)\n        if (p->lo <= addr && addr < p->hi) return p;\n    return NULL;\n}\n\nint main(void) {\n    vma_t *head = NULL;\n    char op;\n    while (scanf(" %c", &op) == 1) {\n        if (op == 'I') {\n            int lo, hi;\n            scanf("%d %d", &lo, &hi);\n            vma_t *x = (vma_t *)calloc(1, sizeof(vma_t));\n            x->lo = lo; x->hi = hi;\n            if (!insert(&head, x)) { free(x); printf("false\\n"); }\n            else printf("true\\n");\n        } else if (op == 'F') {\n            int a; scanf("%d", &a);\n            vma_t *r = find_area(head, a);\n            if (r) printf("%d %d\\n", r->lo, r->hi);\n            else printf("NULL\\n");\n        } else if (op == 'P') {\n            for (vma_t *p = head; p; p = p->next)\n                printf("%d %d\\n", p->lo, p->hi);\n        }\n    }\n    return 0;\n}\n`,
    tests: [
      { name: "样例 1 · 相邻区间", input: "I 0 10\nI 20 30\nI 10 20\nP\nF 15\nF 10\nF 30\nF 5\n", expected: "true\ntrue\ntrue\n0 10\n10 20\n20 30\n10 20\n10 20\nNULL\n0 10\n" },
      { name: "样例 2 · 重叠被拒", input: "I 0 10\nI 5 15\nP\n", expected: "true\nfalse\n0 10\n" },
      { name: "边界 · 非法参数", input: "I 10 10\nI 0 101\nI -1 5\nP\n", expected: "false\nfalse\nfalse\n" },
      { name: "隐藏 · 乱序插入", input: "I 20 30\nI 10 20\nI 0 10\nP\n", expected: "true\ntrue\ntrue\n0 10\n10 20\n20 30\n", hidden: true }
    ]
  },

  {
    id: "eq07", no: "07", title: "把文件内容装入一页", category: "内存",
    tags: ["缺页", "文件映射"], level: 3,
    brief: "缺页时按 VMA 内偏移计算文件偏移，拷内容到新页。",
    statement: `<p>文件映射的 VMA 发生缺页时，要把文件的对应内容拷进新分配的物理页。记：</p>
      <ul><li><code>off = va - vm_start</code>：出错地址在 VMA 内的偏移</li>
      <li><code>file_start = vm_pgoff + off</code>：对应的文件偏移</li>
      <li><code>file_end = min(file_start + PGSIZE, vm_pgoff + vm_filesz)</code></li></ul>
      <p>把 <code>file[file_start .. file_end)</code> 拷到页的偏移 0 处，页内其余字节填 <code>'.'</code>。若 <code>file_start &gt;= vm_pgoff + vm_filesz</code>，整页都是零（BSS），全填 <code>'.'</code>。</p>`,
    params: [
      { name: "va", desc: "出错的虚拟地址" },
      { name: "vm_start", desc: "VMA 起始地址" },
      { name: "vm_pgoff", desc: "VMA 的文件偏移" },
      { name: "vm_filesz", desc: "文件映射长度" },
      { name: "file", desc: "文件内容字符串" }
    ],
    requirements: `<ul><li>实现 <code>void load_page(char *page, int pgsize, int va, int vm_start, int vm_pgoff, int vm_filesz, const char *file)</code>。</li>
      <li>先 memset 整页为 <code>'.'</code>，再拷有效区间。</li>
      <li>注意截断：文件末尾不足一页时只拷剩下的部分。</li></ul>`,
    io: { input: "第一行 va vm_start vm_pgoff vm_filesz pgsize（十进制）；第二行文件内容字符串", output: "长度为 pgsize 的页内容字符串" },
    header: `#include <stdint.h>\n/* 把文件覆盖 va 所在页的内容拷到 page，其余填 '.' */\nvoid load_page(char *page, int pgsize, int va, int vm_start,\n               int vm_pgoff, int vm_filesz, const char *file);`,
    hint: `file_start = vm_pgoff + (va - vm_start)；别从 va 直接当文件偏移用。`,
    explanation: `<p>这是 Lab5 真实踩过的坑：一开始写 <code>memcpy(pa, _sramdisk + bad_addr, ...)</code>，结果页内前面全是 0 → 取指时 Illegal Instruction。正确做法是按「页在 VMA 里的偏移」算文件偏移，拷到新页的 offset 0。</p>
      <p>手册里强调的截断逻辑：<code>if (file_end &gt; vm_pgoff + vm_filesz) file_end = vm_pgoff + vm_filesz;</code>，超出部分是 BSS，保持为 0（本题用 <code>'.'</code> 表示）。</p>`,
    starter: `#include <stdio.h>\n#include <string.h>\n\n/* 把文件 VMA 中覆盖 va 所在页的内容拷到 page；其余字节填 '.' */\nvoid load_page(char *page, int pgsize, int va, int vm_start,\n               int vm_pgoff, int vm_filesz, const char *file) {\n    /* TODO: 在这里实现 */\n}\n\nint main(void) {\n    int va, vs, po, fsz, ps;\n    char file[256];\n    if (scanf("%d %d %d %d %d", &va, &vs, &po, &fsz, &ps) != 5) return 0;\n    scanf("%s", file);\n    char page[64];\n    load_page(page, ps, va, vs, po, fsz, file);\n    page[ps] = '\\0';\n    printf("%s\\n", page);\n    return 0;\n}\n`,
    solution: `#include <stdio.h>\n#include <string.h>\n\nvoid load_page(char *page, int pgsize, int va, int vm_start,\n               int vm_pgoff, int vm_filesz, const char *file) {\n    memset(page, '.', (size_t)pgsize);\n    int off = va - vm_start;\n    int fs = vm_pgoff + off;\n    int limit = vm_pgoff + vm_filesz;\n    int fe = fs + pgsize;\n    if (fe > limit) fe = limit;\n    if (fs < limit && fe > fs)\n        memcpy(page, file + fs, (size_t)(fe - fs));\n}\n\nint main(void) {\n    int va, vs, po, fsz, ps;\n    char file[256];\n    if (scanf("%d %d %d %d %d", &va, &vs, &po, &fsz, &ps) != 5) return 0;\n    scanf("%s", file);\n    char page[64];\n    load_page(page, ps, va, vs, po, fsz, file);\n    page[ps] = '\\0';\n    printf("%s\\n", page);\n    return 0;\n}\n`,
    tests: [
      { name: "样例 1 · 文件够长", input: "8192 8192 0 5 8\nABCDE\n", expected: "ABCDE...\n" },
      { name: "样例 2 · 超出文件范围", input: "12288 8192 0 10 4\n0123456789\n", expected: "....\n" },
      { name: "样例 3 · 有文件偏移", input: "8192 8192 2 6 4\n0123456789\n", expected: "2345\n" },
      { name: "边界 · 空文件", input: "8192 8192 0 0 4\nX\n", expected: "....\n" },
      { name: "隐藏 · 文件末尾截断", input: "8192 8192 0 3 8\nABC\n", expected: "ABC.....\n", hidden: true }
    ]
  },

  {
    id: "eq08", no: "08", title: "判断缺页后该做什么", category: "内存",
    tags: ["缺页", "权限"], level: 2,
    brief: "根据 VMA、权限和页表状态决定 KILL / MAP / RETRY。",
    statement: `<p>发生缺页异常时，内核要依次判断：</p>
      <ol><li>地址不在任何 VMA 内 → <code>KILL</code>（非法访问）</li>
      <li>访问类型不被 VMA 权限允许 → <code>KILL</code></li>
      <li>页表项已经存在（present=1）→ <code>RETRY</code>（可能是竞争，重新执行）</li>
      <li>其余情况 → <code>MAP</code>（分配页并建立映射）</li></ol>
      <p>权限位：<code>R=1, W=2, X=4</code>；访问类型用 <code>'r'/'w'/'x'</code> 表示。</p>`,
    params: [
      { name: "bad", desc: "出错地址" },
      { name: "vs, ve", desc: "VMA 区间 [vs, ve)" },
      { name: "perm", desc: "VMA 权限位" },
      { name: "present", desc: "页表项是否已存在" },
      { name: "acc", desc: "访问类型 r/w/x" }
    ],
    requirements: `<ul><li>实现 <code>const char *fault_action(int bad, int vs, int ve, int perm, int present, char acc)</code>。</li>
      <li>按上面的顺序判断，顺序不能换。</li>
      <li>返回字符串字面量即可：<code>"KILL"</code> / <code>"MAP"</code> / <code>"RETRY"</code>。</li></ul>`,
    io: { input: "一行：bad vs ve perm present acc", output: "KILL / MAP / RETRY" },
    header: `#include <stdint.h>\n/* R=1, W=2, X=4 */\nconst char *fault_action(int bad, int vs, int ve, int perm,\n                         int present, char acc);`,
    hint: `先用 bad < vs || bad >= ve 判越界，再把 acc 映射到对应的权限位。`,
    explanation: `<p>手册里缺页处理的第 2、3 步：「<code>vma = find_vma(...)</code> 找不到就报错停机，别继续」以及「检查权限，不符则 fault」。本题把它浓缩成一个决策函数。</p>
      <p>很多同学漏掉 present 判断——多线程下另一个线程可能已经映射好了，这时候应该 RETRY 而不是重复分配，否则会造成内存泄漏。</p>`,
    starter: `#include <stdio.h>\n\n/* 返回 "KILL" / "MAP" / "RETRY" */\nconst char *fault_action(int bad, int vs, int ve, int perm,\n                         int present, char acc) {\n    /* TODO: 在这里实现 */\n    return "KILL";\n}\n\nint main(void) {\n    int bad, vs, ve, perm, present;\n    char acc;\n    if (scanf("%d %d %d %d %d %c", &bad, &vs, &ve, &perm, &present, &acc) != 6)\n        return 0;\n    printf("%s\\n", fault_action(bad, vs, ve, perm, present, acc));\n    return 0;\n}\n`,
    solution: `#include <stdio.h>\n\nconst char *fault_action(int bad, int vs, int ve, int perm,\n                         int present, char acc) {\n    if (bad < vs || bad >= ve) return "KILL";\n    int need = (acc == 'r') ? 1 : (acc == 'w') ? 2 : 4;\n    if ((perm & need) == 0) return "KILL";\n    if (present) return "RETRY";\n    return "MAP";\n}\n\nint main(void) {\n    int bad, vs, ve, perm, present;\n    char acc;\n    if (scanf("%d %d %d %d %d %c", &bad, &vs, &ve, &perm, &present, &acc) != 6)\n        return 0;\n    printf("%s\\n", fault_action(bad, vs, ve, perm, present, acc));\n    return 0;\n}\n`,
    tests: [
      { name: "样例 1 · 正常缺页", input: "100 0 4096 7 0 r\n", expected: "MAP\n" },
      { name: "样例 2 · 已映射", input: "100 0 4096 7 1 r\n", expected: "RETRY\n" },
      { name: "边界 · 越界地址", input: "5000 0 4096 7 0 r\n", expected: "KILL\n" },
      { name: "边界 · 缺执行权限", input: "100 0 4096 3 0 x\n", expected: "KILL\n" },
      { name: "隐藏 · 缺写权限", input: "100 0 4096 5 0 w\n", expected: "KILL\n", hidden: true }
    ]
  },

  {
    id: "eq09", no: "09", title: "用 CLOCK 选择淘汰页", category: "内存",
    tags: ["页面置换", "CLOCK"], level: 3,
    brief: "二次机会算法：扫到 use=1 就清零继续，use=0 就淘汰。",
    statement: `<p>CLOCK（二次机会）是 LRU 的近似实现。有 <code>n</code> 个页框，每个有一个 use 位和一个时钟指针 <code>hand</code>。</p>
      <p>选牺牲页的过程：从 <code>hand</code> 开始环形扫描——若 <code>use[i]==1</code>，把它清 0，<code>hand</code> 前进一格继续；若 <code>use[i]==0</code>，<strong>i 就是牺牲页</strong>，选完后 <code>hand</code> 前进一格。</p>
      <p>输出牺牲页下标，以及新的 <code>hand</code> 位置。</p>`,
    params: [
      { name: "n", desc: "页框数" },
      { name: "use[]", desc: "各页框的 use 位" },
      { name: "hand", desc: "时钟指针初始位置" }
    ],
    requirements: `<ul><li>实现 <code>int clock_victim(int n, int *use, int *phand)</code>。</li>
      <li>返回牺牲页下标，并通过 <code>*phand</code> 回传新的指针位置。</li>
      <li>扫描时记得把经过的 <code>use=1</code> 清零。</li>
      <li>环形前进用 <code>(i+1) % n</code>。</li></ul>`,
    io: { input: "第一行 n hand；第二行 n 个 0/1", output: "牺牲页下标 新 hand" },
    header: `/* 返回牺牲页下标，并更新 *phand */\nint clock_victim(int n, int *use, int *phand);`,
    hint: `while (1) { if (use[h] == 0) break; use[h] = 0; h = (h+1) % n; }`,
    explanation: `<p>CLOCK 的手册描述：「用一个 use 位环形扫描，遇到 use=1 就清 0 并跳过，遇到 use=0 就淘汰」。</p>
      <p>注意「选完后 hand 还要再前进一格」——这是最常漏的一步。另外循环最多转两圈必然会碰到 0（因为第一圈把 1 都清了），所以不会死循环。</p>`,
    starter: `#include <stdio.h>\n\n/* 返回牺牲页下标，并通过 phand 回传新的 hand */\nint clock_victim(int n, int *use, int *phand) {\n    /* TODO: 在这里实现 */\n    return 0;\n}\n\nint main(void) {\n    int n, hand, use[16], i;\n    if (scanf("%d %d", &n, &hand) != 2) return 0;\n    for (i = 0; i < n; i++) scanf("%d", &use[i]);\n    int v = clock_victim(n, use, &hand);\n    printf("%d %d\\n", v, hand);\n    return 0;\n}\n`,
    solution: `#include <stdio.h>\n\nint clock_victim(int n, int *use, int *phand) {\n    int h = *phand;\n    while (1) {\n        if (use[h] == 0) break;\n        use[h] = 0;\n        h = (h + 1) % n;\n    }\n    int victim = h;\n    *phand = (h + 1) % n;\n    return victim;\n}\n\nint main(void) {\n    int n, hand, use[16], i;\n    if (scanf("%d %d", &n, &hand) != 2) return 0;\n    for (i = 0; i < n; i++) scanf("%d", &use[i]);\n    int v = clock_victim(n, use, &hand);\n    printf("%d %d\\n", v, hand);\n    return 0;\n}\n`,
    tests: [
      { name: "样例 1 · 全 1 转一圈", input: "3 0\n1 1 1\n", expected: "0 1\n" },
      { name: "样例 2 · 立即淘汰", input: "3 0\n0 1 1\n", expected: "0 1\n" },
      { name: "样例 3 · 跨过末尾", input: "4 2\n1 0 1 0\n", expected: "3 0\n" },
      { name: "隐藏 · 指针在中间", input: "2 1\n1 1\n", expected: "1 0\n", hidden: true }
    ]
  },

  {
    id: "eq10", no: "10", title: "FIFO / LRU / OPT 缺页次数", category: "内存",
    tags: ["页面置换", "必考"], level: 3,
    brief: "三种置换算法一次写全，输出各自的缺页次数。",
    statement: `<p>给定访问串和帧数，分别用 <strong>FIFO</strong>、<strong>LRU</strong>、<strong>OPT</strong> 计算缺页次数，按这个顺序输出三个数。</p>
      <ul><li>FIFO：淘汰最早进入内存的页（队列头）。</li>
      <li>LRU：淘汰最久没被访问的页。</li>
      <li>OPT：向前看，淘汰「最晚才会再用到」或「永不再用」的页。</li></ul>`,
    params: [
      { name: "ref[]", desc: "访问串" },
      { name: "m", desc: "访问串长度" },
      { name: "n", desc: "内存帧数" }
    ],
    requirements: `<ul><li>实现三个函数，各返回缺页次数。</li>
      <li>命中时不增加缺页次数；首次载入算缺页。</li>
      <li>OPT 需要扫描未来访问串，注意「永不再用」优先淘汰。</li></ul>`,
    io: { input: "第一行 n m；第二行 m 个页号", output: "一行三个整数：FIFO LRU OPT" },
    header: `int fifo(int *ref, int m, int n);\nint lru(int *ref, int m, int n);\nint opt(int *ref, int m, int n);`,
    hint: `经典自测数据：帧数 3，访问串 1 2 3 4 1 2 5 1 2 3 4 5 → FIFO=9, LRU=10, OPT=7。`,
    explanation: `<p>手册里给了可以直接默写的三段代码。要记牢的坑：</p>
      <ul><li>FIFO 队列：帧满时淘汰 <code>head</code>，然后 head 和 tail 都要前进，别只动一个。</li>
      <li>LRU：用 <code>last[]</code> 记录每次访问的时刻，淘汰时找 <code>last</code> 最小的；命中时也要更新 <code>last</code>。</li>
      <li>OPT：对每个驻留页向后找下一次出现的位置，找不到（永不再用）就立刻淘汰；否则淘汰 <code>next</code> 最大的。</li></ul>`,
    starter: `#include <stdio.h>\n\n/* FIFO 缺页次数 */\nint fifo(int *ref, int m, int n) {\n    /* TODO */\n    return 0;\n}\n\n/* LRU 缺页次数 */\nint lru(int *ref, int m, int n) {\n    /* TODO */\n    return 0;\n}\n\n/* OPT 缺页次数 */\nint opt(int *ref, int m, int n) {\n    /* TODO */\n    return 0;\n}\n\nint main(void) {\n    int n, m, ref[128], i;\n    if (scanf("%d %d", &n, &m) != 2) return 0;\n    for (i = 0; i < m; i++) scanf("%d", &ref[i]);\n    printf("%d %d %d\\n", fifo(ref, m, n), lru(ref, m, n), opt(ref, m, n));\n    return 0;\n}\n`,
    solution: `#include <stdio.h>\n\nint contains(int *a, int cnt, int x) {\n    for (int i = 0; i < cnt; i++) if (a[i] == x) return 1;\n    return 0;\n}\n\nint fifo(int *ref, int m, int n) {\n    int q[64], head = 0, tail = 0, cnt = 0, faults = 0;\n    for (int i = 0; i < m; i++) {\n        int x = ref[i];\n        if (contains(q, cnt, x)) continue;\n        faults++;\n        if (cnt < n) { q[tail] = x; tail = (tail + 1) % n; cnt++; }\n        else { q[tail] = x; tail = (tail + 1) % n; head = (head + 1) % n; }\n    }\n    return faults;\n}\n\nint lru(int *ref, int m, int n) {\n    int pages[64], last[64], cnt = 0, faults = 0;\n    for (int t = 0; t < m; t++) {\n        int x = ref[t], hit = -1;\n        for (int k = 0; k < cnt; k++) if (pages[k] == x) { hit = k; break; }\n        if (hit >= 0) { last[hit] = t; continue; }\n        faults++;\n        if (cnt < n) { pages[cnt] = x; last[cnt] = t; cnt++; }\n        else {\n            int v = 0;\n            for (int k = 1; k < n; k++) if (last[k] < last[v]) v = k;\n            pages[v] = x; last[v] = t;\n        }\n    }\n    return faults;\n}\n\nint opt(int *ref, int m, int n) {\n    int pages[64], cnt = 0, faults = 0;\n    for (int i = 0; i < m; i++) {\n        int x = ref[i];\n        if (contains(pages, cnt, x)) continue;\n        faults++;\n        if (cnt < n) { pages[cnt++] = x; continue; }\n        int victim = -1, farthest = -1;\n        for (int k = 0; k < n; k++) {\n            int next = -1;\n            for (int j = i + 1; j < m; j++)\n                if (ref[j] == pages[k]) { next = j; break; }\n            if (next == -1) { victim = k; break; }\n            if (next > farthest) { farthest = next; victim = k; }\n        }\n        pages[victim] = x;\n    }\n    return faults;\n}\n\nint main(void) {\n    int n, m, ref[128], i;\n    if (scanf("%d %d", &n, &m) != 2) return 0;\n    for (i = 0; i < m; i++) scanf("%d", &ref[i]);\n    printf("%d %d %d\\n", fifo(ref, m, n), lru(ref, m, n), opt(ref, m, n));\n    return 0;\n}\n`,
    tests: [
      { name: "样例 1 · 经典题", input: "3 12\n1 2 3 4 1 2 5 1 2 3 4 5\n", expected: "9 10 7\n" },
      { name: "样例 2 · 全不命中", input: "3 4\n1 2 3 4\n", expected: "4 4 4\n" },
      { name: "边界 · 两帧交替", input: "2 6\n1 2 1 2 1 2\n", expected: "2 2 2\n" },
      { name: "边界 · 单帧", input: "1 4\n1 2 3 4\n", expected: "4 4 4\n" },
      { name: "隐藏 · 全命中", input: "3 5\n1 1 1 1 1\n", expected: "1 1 1\n", hidden: true }
    ]
  },

  {
    id: "eq11", no: "11", title: "模拟 do_timer + schedule", category: "调度",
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
      <p>这是最像上机题的一道，建议默写到不看答案能编译通过为止。</p>`,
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
    id: "eq12", no: "12", title: "FCFS / SJF 等待时间", category: "调度",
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
    id: "eq13", no: "13", title: "RR 时间片轮转", category: "调度",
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
    id: "eq14", no: "14", title: "并发转账", category: "同步",
    tags: ["互斥锁", "高并发", "高频"], level: 3,
    brief: "多线程同时给共享账户加钱，用锁保证结果精确。",
    statement: `<p><code>n</code> 个线程，每个线程循环 <code>iterations</code> 次，每次给全局账户 <code>balance</code> 加 1。正确的最终余额应该是 <code>n * iterations</code>。</p>
      <p>题目里的 starter 故意没有加锁（还插了 <code>sched_yield()</code> 放大竞态），你要用已有的互斥锁 <code>lock</code> 保护更新，让结果精确。</p>`,
    params: [
      { name: "n", desc: "线程数" },
      { name: "iterations", desc: "每线程循环次数" },
      { name: "balance", desc: "共享账户" }
    ],
    requirements: `<ul><li>用 <code>pthread_mutex_lock</code> / <code>unlock</code> 包住对 <code>balance</code> 的读写。</li>
      <li>锁必须配对：所有路径都要 unlock。</li>
      <li>临界区尽量小——只包住 <code>balance++</code> 那一句。</li></ul>`,
    io: { input: "一行两个整数：n iterations", output: "最终余额" },
    header: `#include <pthread.h>\nstatic long balance = 0;\nstatic pthread_mutex_t lock = PTHREAD_MUTEX_INITIALIZER;\nstatic int iterations;\n\nvoid *transfer(void *arg);`,
    hint: `for (i...) { pthread_mutex_lock(&lock); balance++; pthread_mutex_unlock(&lock); }`,
    explanation: `<p>手册同步篇的第一条铁律：锁配对 + 临界区最小。<code>balance++</code> 看着是一句，实际是「读-改-写」三步，不加锁必然丢更新。</p>
      <p>别把整个循环包进一把锁——那样虽然结果正确，但等于串行执行，而且老师 tips 里明确会看「锁范围」。正确做法是每次加 1 前后各加一次锁操作。</p>
      <p>这就是老师说的「大样例、高并发」自测：用 10 万次以上循环跑，确认结果精确。</p>`,
    starter: `#include <stdio.h>\n#include <pthread.h>\n#include <sched.h>\n\n#define MAX_T 16\nstatic long balance = 0;\nstatic pthread_mutex_t lock = PTHREAD_MUTEX_INITIALIZER;\nstatic int iterations;\n\nvoid *transfer(void *arg) {\n    (void)arg;\n    /* TODO: 用 lock 保护 balance 的更新 */\n    for (int i = 0; i < iterations; i++) {\n        balance = balance + 1;\n        if (i % 64 == 0) sched_yield();\n    }\n    return NULL;\n}\n\nint main(void) {\n    int n;\n    if (scanf("%d %d", &n, &iterations) != 2) return 0;\n    pthread_t t[MAX_T];\n    for (int i = 0; i < n; i++) pthread_create(&t[i], NULL, transfer, NULL);\n    for (int i = 0; i < n; i++) pthread_join(t[i], NULL);\n    printf("%ld\\n", balance);\n    return 0;\n}\n`,
    solution: `#include <stdio.h>\n#include <pthread.h>\n#include <sched.h>\n\n#define MAX_T 16\nstatic long balance = 0;\nstatic pthread_mutex_t lock = PTHREAD_MUTEX_INITIALIZER;\nstatic int iterations;\n\nvoid *transfer(void *arg) {\n    (void)arg;\n    for (int i = 0; i < iterations; i++) {\n        pthread_mutex_lock(&lock);\n        balance = balance + 1;\n        pthread_mutex_unlock(&lock);\n        if (i % 64 == 0) sched_yield();\n    }\n    return NULL;\n}\n\nint main(void) {\n    int n;\n    if (scanf("%d %d", &n, &iterations) != 2) return 0;\n    pthread_t t[MAX_T];\n    for (int i = 0; i < n; i++) pthread_create(&t[i], NULL, transfer, NULL);\n    for (int i = 0; i < n; i++) pthread_join(t[i], NULL);\n    printf("%ld\\n", balance);\n    return 0;\n}\n`,
    tests: [
      { name: "样例 1", input: "2 100000\n", expected: "200000\n" },
      { name: "样例 2 · 四线程", input: "4 50000\n", expected: "200000\n" },
      { name: "边界 · 八线程", input: "8 10000\n", expected: "80000\n" },
      { name: "边界 · 单线程", input: "1 100\n", expected: "100\n" }
    ]
  },

  {
    id: "eq15", no: "15", title: "实现可关闭的队列", category: "同步",
    tags: ["条件变量", "生产者消费者", "高频"], level: 4,
    brief: "带 close 语义的生产者消费者：关闭且排空后消费者才退出。",
    statement: `<p>经典有界缓冲区（容量固定 16），<code>nprod</code> 个生产者各生产 <code>total/nprod</code> 个 item，<code>ncons</code> 个消费者取走 item。</p>
      <p>关键在「关闭」语义：每生产完自己的份额，最后一个生产者把 <code>closed</code> 置 1 并广播；消费者在「缓冲区空 <strong>且</strong> closed」时才退出，否则继续等。</p>
      <p>程序最后打印消费者取走的总数，正确值应等于 <code>total</code>。</p>`,
    params: [
      { name: "total", desc: "总 item 数" },
      { name: "nprod", desc: "生产者数" },
      { name: "ncons", desc: "消费者数" }
    ],
    requirements: `<ul><li>生产者：lock → <code>while (count == CAP) wait(not_full)</code> → 写入 → signal(not_empty) → unlock。</li>
      <li>消费者：lock → <code>while (count == 0 &amp;&amp; !closed) wait(not_empty)</code> → 判断退出 → 取出 → signal(not_full) → unlock。</li>
      <li>等待必须用 <code>while</code> 不能用 <code>if</code>（虚假唤醒 + 多线程抢资源）。</li>
      <li>退出前必须 unlock，否则其他线程永久阻塞。</li></ul>`,
    io: { input: "一行三个整数：total nprod ncons", output: "消费者取走的 item 总数" },
    header: `#define CAP 16\nstatic int buf[CAP], head, tail, count;\nstatic int closed, consumed, total, nprod, ncons, per_prod;\nstatic pthread_mutex_t m = PTHREAD_MUTEX_INITIALIZER;\nstatic pthread_cond_t not_full  = PTHREAD_COND_INITIALIZER;\nstatic pthread_cond_t not_empty = PTHREAD_COND_INITIALIZER;`,
    hint: `关闭判断放在锁内：if (count == 0 && closed) { unlock; break; }`,
    explanation: `<p>这题把手册同步篇的三条铁律全考了：</p>
      <ol><li>等待用 <code>while</code> 不用 <code>if</code>——醒来后条件可能已被别的线程改变。</li>
      <li>锁配对——包括 <code>break</code> 退出路径在内，每条路径都要 unlock。</li>
      <li>临界区最小——只有读写 buf / count / closed 的几行在锁内。</li></ol>
      <p>另一个高频死锁：抱着 mutex 去等条件，或者生产者拿不到 mutex 就没法 signal。本题的等待都在持有 m 的情况下调用 <code>pthread_cond_wait</code>（它会自动释放 m），这是正确写法。</p>`,
    starter: `#include <stdio.h>\n#include <pthread.h>\n\n#define CAP 16\nstatic int buf[CAP], head = 0, tail = 0, count = 0;\nstatic int closed = 0, consumed = 0, total, nprod, ncons, per_prod;\nstatic pthread_mutex_t m = PTHREAD_MUTEX_INITIALIZER;\nstatic pthread_cond_t not_full  = PTHREAD_COND_INITIALIZER;\nstatic pthread_cond_t not_empty = PTHREAD_COND_INITIALIZER;\n\nvoid *producer(void *arg) {\n    (void)arg;\n    for (int i = 0; i < per_prod; i++) {\n        /* TODO: 等 not_full，写入 buf[tail]，signal not_empty */\n    }\n    pthread_mutex_lock(&m);\n    if (--nprod == 0) { closed = 1; pthread_cond_broadcast(&not_empty); }\n    pthread_mutex_unlock(&m);\n    return NULL;\n}\n\nvoid *consumer(void *arg) {\n    (void)arg;\n    while (1) {\n        /* TODO: while(count==0 && !closed) 等待；\n           若 count==0 && closed 则 unlock 后 break；\n           否则取走一个，signal not_full，unlock，consumed++ */\n    }\n    return NULL;\n}\n\nint main(void) {\n    if (scanf("%d %d %d", &total, &nprod, &ncons) != 3) return 0;\n    per_prod = total / nprod;\n    pthread_t p[16], c[16];\n    for (int i = 0; i < nprod; i++) pthread_create(&p[i], NULL, producer, NULL);\n    for (int i = 0; i < ncons; i++) pthread_create(&c[i], NULL, consumer, NULL);\n    for (int i = 0; i < nprod; i++) pthread_join(p[i], NULL);\n    for (int i = 0; i < ncons; i++) pthread_join(c[i], NULL);\n    printf("%d\\n", consumed);\n    return 0;\n}\n`,
    solution: `#include <stdio.h>\n#include <pthread.h>\n\n#define CAP 16\nstatic int buf[CAP], head = 0, tail = 0, count = 0;\nstatic int closed = 0, consumed = 0, total, nprod, ncons, per_prod;\nstatic pthread_mutex_t m = PTHREAD_MUTEX_INITIALIZER;\nstatic pthread_cond_t not_full  = PTHREAD_COND_INITIALIZER;\nstatic pthread_cond_t not_empty = PTHREAD_COND_INITIALIZER;\n\nvoid *producer(void *arg) {\n    (void)arg;\n    for (int i = 0; i < per_prod; i++) {\n        pthread_mutex_lock(&m);\n        while (count == CAP) pthread_cond_wait(&not_full, &m);\n        buf[tail] = 1;\n        tail = (tail + 1) % CAP;\n        count++;\n        pthread_cond_signal(&not_empty);\n        pthread_mutex_unlock(&m);\n    }\n    pthread_mutex_lock(&m);\n    if (--nprod == 0) { closed = 1; pthread_cond_broadcast(&not_empty); }\n    pthread_mutex_unlock(&m);\n    return NULL;\n}\n\nvoid *consumer(void *arg) {\n    (void)arg;\n    while (1) {\n        pthread_mutex_lock(&m);\n        while (count == 0 && !closed) pthread_cond_wait(&not_empty, &m);\n        if (count == 0 && closed) { pthread_mutex_unlock(&m); break; }\n        int item = buf[head];\n        head = (head + 1) % CAP;\n        count--;\n        consumed++;\n        pthread_cond_signal(&not_full);\n        pthread_mutex_unlock(&m);\n        (void)item;\n    }\n    return NULL;\n}\n\nint main(void) {\n    if (scanf("%d %d %d", &total, &nprod, &ncons) != 3) return 0;\n    per_prod = total / nprod;\n    pthread_t p[16], c[16];\n    for (int i = 0; i < nprod; i++) pthread_create(&p[i], NULL, producer, NULL);\n    for (int i = 0; i < ncons; i++) pthread_create(&c[i], NULL, consumer, NULL);\n    for (int i = 0; i < nprod; i++) pthread_join(p[i], NULL);\n    for (int i = 0; i < ncons; i++) pthread_join(c[i], NULL);\n    printf("%d\\n", consumed);\n    return 0;\n}\n`,
    tests: [
      { name: "样例 1", input: "100 2 2\n", expected: "100\n" },
      { name: "样例 2 · 高并发", input: "1000 4 4\n", expected: "1000\n" },
      { name: "边界 · 单对单", input: "10 1 1\n", expected: "10\n" },
      { name: "隐藏 · 消费者多于生产者", input: "60 3 8\n", expected: "60\n", hidden: true }
    ]
  },

  {
    id: "eq16", no: "16", title: "分页地址转换", category: "内存",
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
    id: "eq17", no: "17", title: "伙伴系统：求伙伴地址", category: "内存",
    tags: ["buddy", "位运算"], level: 2,
    brief: "用异或一步求出给定块的伙伴地址。",
    statement: `<p>伙伴系统里，阶为 <code>order</code> 的块大小是 <code>2^order</code>。互为伙伴的两个块地址只差一个 bit：</p>
      <p><code>buddy = addr ^ (1 &lt;&lt; (order + 1))</code></p>
      <p>输入地址和阶（地址用十六进制），输出伙伴地址的十六进制（小写，无 <code>0x</code>）。</p>`,
    params: [
      { name: "addr", desc: "块起始地址" },
      { name: "order", desc: "块的阶" }
    ],
    requirements: `<ul><li>实现 <code>unsigned long long buddy_addr(unsigned long long addr, int order)</code>。</li>
      <li>必须用 <code>1ULL</code> 防止 32 位溢出。</li>
      <li>输出小写十六进制，不带前缀。</li></ul>`,
    io: { input: "一行：addr order（addr 为十六进制）", output: "伙伴地址的十六进制" },
    header: `unsigned long long buddy_addr(unsigned long long addr, int order);`,
    hint: `直接 return addr ^ (1ULL << (order + 1));`,
    explanation: `<p>手册伙伴系统的三个公式之一：「两个互为伙伴的块地址只差 <code>1 &lt;&lt; (order+1)</code>」。用异或而不是加减，是因为伙伴关系是<strong>对称</strong>的：<code>buddy(buddy(x)) == x</code>。</p>
      <p>释放后的合并流程：<code>while (伙伴空闲 &amp;&amp; order &lt; MAX) { 摘掉伙伴; order++; }</code>，本题只考最核心的伙伴地址计算。</p>`,
    starter: `#include <stdio.h>\n\n/* 返回 addr 对应 order 阶块的伙伴地址 */\nunsigned long long buddy_addr(unsigned long long addr, int order) {\n    /* TODO: 在这里实现 */\n    return 0;\n}\n\nint main(void) {\n    unsigned long long a;\n    int o;\n    if (scanf("%llx %d", &a, &o) != 2) return 0;\n    printf("%llx\\n", buddy_addr(a, o));\n    return 0;\n}\n`,
    solution: `#include <stdio.h>\n\nunsigned long long buddy_addr(unsigned long long addr, int order) {\n    return addr ^ (1ULL << (order + 1));\n}\n\nint main(void) {\n    unsigned long long a;\n    int o;\n    if (scanf("%llx %d", &a, &o) != 2) return 0;\n    printf("%llx\\n", buddy_addr(a, o));\n    return 0;\n}\n`,
    tests: [
      { name: "样例 1", input: "1000 2\n", expected: "1008\n" },
      { name: "样例 2 · 对称性", input: "1008 2\n", expected: "1000\n" },
      { name: "样例 3 · 高阶", input: "2000 5\n", expected: "2040\n" },
      { name: "隐藏 · order 0", input: "3000 0\n", expected: "3002\n", hidden: true }
    ]
  },

  {
    id: "eq18", no: "18", title: "信号量版生产者消费者", category: "同步",
    tags: ["信号量", "生产者消费者", "bonus"], level: 3,
    brief: "用 sem_t 实现有界缓冲区，哨兵值让消费者优雅退出。",
    statement: `<p>用信号量实现有界缓冲区（容量 8）：<code>empty</code> 初值 CAP，<code>full</code> 初值 0，互斥锁保护缓冲区。</p>
      <p>生产者生产完自己的份额后直接结束；主函数在 join 完生产者后，往缓冲区里写入 <code>ncons</code> 个值为 <code>-1</code> 的哨兵（同样要先占 empty 空位、再 post full）。<strong>每个消费者取到一个 <code>-1</code> 就退出</strong>，不再投回。最后打印消费者取到的正常 item 总数。</p>`,
    params: [
      { name: "empty / full", desc: "同步信号量，初值 CAP / 0" },
      { name: "m", desc: "保护缓冲区的互斥锁" },
      { name: "total", desc: "总 item 数" }
    ],
    requirements: `<ul><li>生产者：sem_wait(empty) → lock → 写 → unlock → sem_post(full)。</li>
      <li>消费者：sem_wait(full) → lock → 取 → unlock，取到 -1 就 break（不重投）。</li>
      <li>信号量的值由<strong>资源数量</strong>决定：empty=CAP、full=0、mutex=1。</li>
      <li>别把互斥锁的初值设成线程数——那样互斥会失效。</li></ul>`,
    io: { input: "一行三个整数：total nprod ncons", output: "消费者取到的正常 item 总数" },
    header: `#define CAP 8\nstatic int buf[CAP], head, tail, consumed, total, nprod, ncons, per_prod;\nstatic sem_t empty, full;\nstatic pthread_mutex_t m = PTHREAD_MUTEX_INITIALIZER;`,
    hint: `sem_wait(&empty) 在写之前；sem_post(&full) 在写之后。消费者反过来。`,
    explanation: `<p>手册里的坑：「信号量的值由资源数量决定，不由变量名决定。<code>mutex=2</code> 两个 wait 后 2→1→0，双方都不阻塞，互斥失效。」</p>
      <p>还有一个顺序坑：先等资源信号量，再拿保护结构的互斥锁。反过来（抱着 mutex 等 full/empty）会死锁。</p>
      <p>哨兵机制：主函数写入 ncons 个 -1，每个消费者取到一个就退出；消费者取到 -1 后不再 post empty，也不重投。</p>`,
    starter: `#include <stdio.h>\n#include <pthread.h>\n#include <semaphore.h>\n\n#define CAP 8\nstatic int buf[CAP], head = 0, tail = 0, consumed = 0;\nstatic int total, nprod, ncons, per_prod;\nstatic sem_t empty, full;\nstatic pthread_mutex_t m = PTHREAD_MUTEX_INITIALIZER;\n\nvoid *producer(void *arg) {\n    (void)arg;\n    for (int i = 0; i < per_prod; i++) {\n        /* TODO: 等 empty → lock → 写 buf[tail] → unlock → post full */\n    }\n    return NULL;\n}\n\nvoid *consumer(void *arg) {\n    (void)arg;\n    while (1) {\n        /* TODO: 等 full → lock → 取 buf[head] → unlock\n           若取到 -1：break（不重投）；否则 post empty 且 consumed++ */\n    }\n    return NULL;\n}\n\nint main(void) {\n    if (scanf("%d %d %d", &total, &nprod, &ncons) != 3) return 0;\n    per_prod = total / nprod;\n    sem_init(&empty, 0, CAP);\n    sem_init(&full, 0, 0);\n    pthread_t p[16], c[16];\n    for (int i = 0; i < nprod; i++) pthread_create(&p[i], NULL, producer, NULL);\n    for (int i = 0; i < ncons; i++) pthread_create(&c[i], NULL, consumer, NULL);\n    for (int i = 0; i < nprod; i++) pthread_join(p[i], NULL);\n    /* 投递 ncons 个哨兵：占 empty 空位 → 写 -1 → post full */\n    for (int i = 0; i < ncons; i++) {\n        sem_wait(&empty);\n        pthread_mutex_lock(&m);\n        buf[tail] = -1;\n        tail = (tail + 1) % CAP;\n        pthread_mutex_unlock(&m);\n        sem_post(&full);\n    }\n    for (int i = 0; i < ncons; i++) pthread_join(c[i], NULL);\n    printf("%d\\n", consumed);\n    return 0;\n}\n`,
    solution: `#include <stdio.h>\n#include <pthread.h>\n#include <semaphore.h>\n\n#define CAP 8\nstatic int buf[CAP], head = 0, tail = 0, consumed = 0;\nstatic int total, nprod, ncons, per_prod;\nstatic sem_t empty, full;\nstatic pthread_mutex_t m = PTHREAD_MUTEX_INITIALIZER;\n\nvoid *producer(void *arg) {\n    (void)arg;\n    for (int i = 0; i < per_prod; i++) {\n        sem_wait(&empty);\n        pthread_mutex_lock(&m);\n        buf[tail] = 1;\n        tail = (tail + 1) % CAP;\n        pthread_mutex_unlock(&m);\n        sem_post(&full);\n    }\n    return NULL;\n}\n\nvoid *consumer(void *arg) {\n    (void)arg;\n    while (1) {\n        sem_wait(&full);\n        pthread_mutex_lock(&m);\n        int item = buf[head];\n        head = (head + 1) % CAP;\n        pthread_mutex_unlock(&m);\n        if (item == -1) break;\n        sem_post(&empty);\n        consumed++;\n    }\n    return NULL;\n}\n\nint main(void) {\n    if (scanf("%d %d %d", &total, &nprod, &ncons) != 3) return 0;\n    per_prod = total / nprod;\n    sem_init(&empty, 0, CAP);\n    sem_init(&full, 0, 0);\n    pthread_t p[16], c[16];\n    for (int i = 0; i < nprod; i++) pthread_create(&p[i], NULL, producer, NULL);\n    for (int i = 0; i < ncons; i++) pthread_create(&c[i], NULL, consumer, NULL);\n    for (int i = 0; i < nprod; i++) pthread_join(p[i], NULL);\n    /* 投递哨兵 */\n    for (int i = 0; i < ncons; i++) {\n        sem_wait(&empty);\n        pthread_mutex_lock(&m);\n        buf[tail] = -1;\n        tail = (tail + 1) % CAP;\n        pthread_mutex_unlock(&m);\n        sem_post(&full);\n    }\n    for (int i = 0; i < ncons; i++) pthread_join(c[i], NULL);\n    printf("%d\\n", consumed);\n    return 0;\n}\n`,
    tests: [
      { name: "样例 1", input: "100 2 2\n", expected: "100\n" },
      { name: "样例 2", input: "1000 4 4\n", expected: "1000\n" },
      { name: "边界 · 消费者多于生产者", input: "60 3 8\n", expected: "60\n" },
      { name: "隐藏 · 单对单", input: "10 1 1\n", expected: "10\n", hidden: true }
    ]
  }
];

if (typeof module !== "undefined") module.exports = PROBLEMS;
