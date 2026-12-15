---
title: Linux 第 7 讲 · 文件系统
tags:
  - OS
  - Linux
  - 文件系统
  - VFS
  - ext2
aliases:
  - OS/notes/L7 Linux文件系统
  - OS/L7 Linux文件系统
---

# Linux 第 7 讲 · 文件系统

> 来源：`L7 Linux文件系统.pdf`，97 页。前置 [[OS/第 11 章 · 文件系统实现|Chapter 11]]，概念对应 [[OS/第 10 章 · 文件系统接口|Chapter 10]]。课件基于历史版本内核讲解（`first_inode`、`NR_OPEN 256`、`get_sb` 等为当时的实现），结构体字段与函数名只说明机制，不作为跨版本不变量；课件中 inode 多级索引的"指针级数"表述（第 13/14/15 项为二、三、四级指针）与第 11 章"12 直接 + 一、二、三级间接"的表述同义。

## 1. Linux 文件系统概述（7.1）

课件 4–15 页。文件系统是对一个存储设备上的数据和元数据进行组织的机制，也可以把它看作一个协议。Linux 通过一组通用的 API 函数，在多种存储设备上支持多种文件系统。

**树型层次结构**：Linux 文件系统采用多级目录的树型层次结构管理文件，最上层是根目录 `/`。无论什么类型的文件系统都安装（mount）到一个目录下，并隐藏目录中原有内容；这个目录叫安装目录或安装点（mount point），卸载后原内容重新显示。

![课件 Linux 文件系统目录结构](OS/pictures/L7%20Linux%E6%96%87%E4%BB%B6%E7%B3%BB%E7%BB%9F/%E5%AD%A3%E8%80%81%E5%B8%88-p005.png)

![课件 File System and mount：不同文件系统挂到目录树](OS/pictures/L7%20Linux%E6%96%87%E4%BB%B6%E7%B3%BB%E7%BB%9F/%E5%AD%A3%E8%80%81%E5%B8%88-p006.png)

课件 mount 示例图中：根分区是 Ext4；一块硬盘（Ext2）被分配只存用户数据挂到 `home/`；U 盘（FAT32）挂到 `media/usb/`；光驱（ISO9660）挂到 `media/cdrom/`。

**文件名与控制信息分开管理**：Linux 缺省文件系统（ext2/ext3/ext4）继承 UNIX，把文件名和文件控制信息（属性）分开，控制信息单独组成一个称为 inode（索引节点）的数据结构。每个文件对应一个 inode，有唯一编号（inode 号，整型值）；目录项主要由文件名和 inode 号组成。

课件给出 ext2 目录项结构（`ext2_dir_entry_2`）：`inode`（inode 号）、`rec_len`（目录项长度）、`name_len`（名字长度，`EXT2_NAME_LEN` 为 255）、`file_type`（文件类型，低 3 位：UNKNOWN、REG_FILE、DIR、CHRDEV、BLKDEV、FIFO、SOCK、SYMLINK）、`name`（文件名）。

**文件类型**：

- 普通文件：文件名最长不超过 255 个字符，可用除保留字符以外的任何字符命名；强烈建议不用非打印字符、空白字符和 shell 保留字符；扩展名对 Linux 系统本身没有任何意义（`.c` 是 C 编译器要求的约定）。
- 目录文件：目录所含目录项组成的文件，只允许系统修改；用户进程可读不能改；两个特殊目录项 `.` 代表目录本身，`..` 表示父目录。
- 字符设备文件与块设备文件：Linux 把对设备的 I/O 作为对文件的读写，内核提供设备处理与文件处理的统一接口。块设备以块为单位传送数据，字符设备以字符为单位。示例：`fd0`（软驱 0）、`hda`（IDE 硬盘 a）、`tty`（终端）、`sda`（SATA/SCSI 硬盘 a）。设备文件在 `/dev` 目录下。
- 管道（FIFO）文件：进程间通信，Linux 把管道作为文件处理。
- 链接文件（符号链接文件）：提供共享文件的一种方法。
- socket 文件。

**访问权限**：三类用户——所有者（owner users）、组（group users）、其他人（Other users）；三种权限 r/w/x。对文件：读允许读，写允许写、修改和删除，执行允许运行。对目录：r 允许列出目录内容（`ls`）；w 允许建立新文件、删除子目录和文件；x 允许搜索目录——没有目录的 x 权限就不能用 `ls -l` 列出内容或用 `cd` 进入该目录。

课件 `ls -l` 示例：`-rwxr--r-- 1 sarwar faculty 163 may 05 23:13 temp`，字段依次为文件类型、访问权限、链接计数、所有者、所在组、文件大小、日期、时间、文件名。

**文件系统类型**三大类：基于磁盘的文件系统（ext2/ext3/ext4、VFAT、NTFS 等）；网络文件系统（NFS 等）；特殊文件系统（proc、devfs、sysfs 等）。Linux 标准内核中支持的文件系统超过 50 种；标准文件系统是 ext2/ext3/ext4，系统把它的磁盘分区作为根文件系统。

**/proc 虚拟文件系统**：获取系统状态信息并修改某些配置。如 `cat /proc/meminfo` 查看内存；`procinfo` 命令显示大量系统信息；`/proc/sys` 是特殊目录，支持直接用文件系统操作更改系统配置（如 `/proc/sys/fs/file-max`）；`/proc/self` 是当前进程目录的符号链接，`status` 文件包含 PCB 中的许多状态信息（`cat /proc/self/status`）。

## 2. VFS 虚拟文件系统（7.2）

课件 17–56 页，本讲核心。

**VFS 的定义与位置**：Linux 把各种不同物理文件系统的所有特性进行抽象，建立起一个面向各种物理文件系统的转换机制，把不同物理文件系统转换为一个具有统一共性的虚拟文件系统，这个转换机制称为虚拟文件系统转换 VFS（Virtual Filesystem Switch/System）。VFS 并不是一种实际的文件系统：ext2/ext4 等物理文件系统存在于外存空间，而 VFS 仅存在于内存。VFS 上面是对 open、close、read、write 之类函数的通用 API 抽象；VFS 下面是文件系统抽象，定义上层函数的实现方式；文件系统源代码在 `linux/fs` 中找到。

**VFS 的作用示例**：`cp /media/usb1/TEST /tmp/test`——`/media/usb1/` 是 U 盘 FAT32 文件系统的挂载点，`/tmp` 是 ext2 文件系统中的目录；cp 命令不需要知道两个路径分别是什么文件系统类型，通过 VFS 提供的系统调用接口进行文件操作。

**通用文件模型的四种数据对象**：

| 对象 | 存储内容 | 对应磁盘上的结构 |
| --- | --- | --- |
| 超级块对象 superblock | 已安装文件系统的信息 | 文件系统超级块或控制块 |
| 索引节点对象 inode object | 某个文件的信息 | 文件控制块 |
| 目录项对象 dentry object | 一个目录项，路径的组成部分 | 目录项 |
| 文件对象 file object | 打开文件与进程的关联信息 | 不对应（文件打开期间存在于内存） |

![课件进程与 VFS 的交互](OS/pictures/L7%20Linux%E6%96%87%E4%BB%B6%E7%B3%BB%E7%BB%9F/%E5%AD%A3%E8%80%81%E5%B8%88-p022.png)

### 2.1 超级块对象

超级块是文件系统中描述整体组织和结构的信息体；VFS 超级块是各种具体文件系统在安装时建立的、卸载时自动删除；对每种已安装的文件系统，内存中都有对应的超级块，其数据主要来自该文件系统的超级块。数据结构为 `super_block`（`include/linux/fs.h`），课件列出关键字段：`s_list`（超级块链表）、`s_dev`（设备描述符）、`s_blocksize`（块大小）、`s_maxbytes`（最大文件）、`s_type`（文件系统类型）、`s_op`（超级块操作）、`s_root`（根目录 dentry）、`s_dirty`（脏 inode 链表）、`s_fs_info`（文件系统私有数据——ext2 安装时经 `ext2_fill_super()` 填写 `ext2_sb_info` 挂在此指针上）。

**VFS 超级块的操作**：不同文件系统完成同样功能的操作函数代码不同，每种文件系统有自己的操作函数；由 VFS 接口通过转换调用——`s_op` 指向 `super_operations` 结构（一系列操作函数指针的入口地址），统一形式如 `s_op->read_inode()` 即可调用各自文件系统的读 inode 函数。课件列出主要函数：`read_inode()`（用磁盘信息填充 inode 对象）、`dirty_inode()`（标记 inode 已脏）、`write_inode()`（把 inode 信息转换为磁盘相关信息写回）、`put_inode()`（释放一个引用时调用，不代表没人用）、`delete_inode()`（引用计数到 0 时调用，删除磁盘数据块、磁盘 inode 与 VFS inode）、`put_super()`（卸载时释放超级块对象）、`write_super()`（更新超级块）、`statfs()`（文件系统统计信息）、`remount_fs()`（按选项重新 mount）、`clear_inode()`（类似 put_inode 但删除含数据的内存 inode 结构）、`umount_begin()`（开始 umount 并中断其它 mount，用于网络文件系统）。

### 2.2 索引节点对象

以 ext2/ext3/ext4 为基本文件系统的 Linux 在 VFS 中也设置了 inode 结构。物理文件系统的 inode 在外存、长期存在、是静态的；VFS 的 inode 对象在内存，仅在需要时建立、不再需要时撤消，是动态结构。课件列出 `struct inode` 关键字段：`i_hash`/`i_list`/`i_dentry`（hash、链表、dentry 链表指针）、`i_dev`（主设备号）、`i_ino`（外存 inode 号）、`i_mode`（文件类型和访问权限）、`i_nlink`（链接数）、`i_uid`/`i_gid`（所有者/用户组标识）、`i_rdev`（次设备号）、`i_size`（文件长度）、`i_atime`/`i_mtime`/`i_ctime`（访问/修改/创建时间）、`i_blksize`/`i_blocks`（块尺寸、块数）、`i_op`（inode 操作函数入口表）、`i_sb`（所属 VFS 超级块）、`i_flock`（文件锁定链表）、`i_count`（使用计数）、`i_dirt`（修改标志）等。

- VFS inode 与文件的对应关系通过 `i_dev` + `i_ino` 建立，唯一指定某设备上的一个文件或目录。
- VFS inode 是物理设备上文件/目录 inode 在内存中的统一映像（如 EXT2 的 `ext2_inode_info`）。
- `i_lock` 表示 inode 被锁定禁止访问；`i_flock` 表示对应文件被锁定。
- VFS inode 组成双向链表（课件版本：全局变量 `first_inode` 指向表头，空闲 inode 从表头加入、占用的从表尾加入）；管理全局变量：`max_inodes`（最大数量）、`nr_inodes`（当前使用数）、`nr_free_inodes`（空闲数）。

**inode 操作函数**：`inode_operations` 结构由 `i_op` 指向。针对目录 inode 的操作：`create`（创建文件，VFS 已确认文件名不存在）、`lookup`（检查文件是否在该目录）、`link`（创建硬链接 hard link）、`unlink`（删除文件）、`symlink`（创建软链接 soft link）、`mkdir`/`rmdir`（创建/删除子目录）、`mknod`（创建设备文件）。其他：`rename`（改名）、`readlink`（读软链接指向的文件名）、`follow_link`（跟踪软链接到目标 inode）、`put_link`（释放 follow_link 的资源）、`truncate`（改变文件大小）、`permission`（获取访问权限）、`setattr`（设置属性，chmod 调用它）、`getattr`（查看属性，stat 调用它）、`setxattr`/`getxattr`/`listxattr`/`removexattr`（特殊属性）。

### 2.3 目录项对象

每个文件除 inode 外还有一个目录项 dentry 数据结构；每个 dentry 代表路径中的一个特定部分（如 `/`、`bin`、`vi`；`/mnt/cdrom/foo` 的 `/`、`mnt`、`cdrom`、`foo` 都属于目录项对象，也可包括安装点）。作用是帮助实现文件的快速定位，还起到缓冲作用。

`struct dentry` 关键字段：`d_count`（引用计数）、`d_inode`（与文件名关联的 inode）、`d_parent`（父目录目录项）、`d_hash`（哈希表）、`d_lru`（未使用 LRU 链表）、`d_child`（父目录的子目录项链表）、`d_subdirs`（子目录链表）、`d_alias`（索引节点别名链表）、`d_mounted`（安装点）、`d_name`（目录项名，可快速查找）、`d_op`（操作函数）、`d_sb`（所属超级块）、`d_fsdata`（具体文件系统数据）、`d_iname`（短文件名）。

课件另有 dentry 结构和指针关系图：A 为父节点目录，B、C、D 为它的三个儿子，各自通过 `d_parent`、`d_child`、`d_subdirs` 互指。

`dentry_operations`：`d_revalidate()`（判定目录项是否有效）、`d_hash()`（生成哈希值）、`d_compare()`（比较两个文件名）、`d_delete()`（删除 `d_count` 为 0 的目录项）、`d_release()`（释放目录项对象）、`d_iput()`（丢弃目录项对应的索引节点）。

**dentry cache 与 inode cache**：为加速对常用目录的访问，VFS 维护目录项缓存；为加快文件查找速度维护 inode 节点缓存，加速对所有已装配文件系统的访问；两者都用 hash 表把缓存对象组织起来。

### 2.4 文件对象

文件对象 file 表示进程已打开的文件，只有文件被打开时才在内存中建立；由相应的 `open()` 系统调用创建、`close()` 系统调用销毁。`struct file` 关键字段：`f_list`（file 结构链表）、`f_dentry`（关联的 dentry 对象）、`f_vfsmnt`（对应的 vfsmount）、`f_op`（文件对象操作集合）、`f_count`（打开引用计数）、`f_flags`（open 时设定的标志）、`f_mode`（读写权限）、`f_pos`（读写当前位置）。

`file_operations`（由 `f_op` 指向）主要函数：`llseek`（移动文件内部偏移量）、`read`/`write`（读/写文件）、`aio_read`/`aio_write`（异步读写，被 io_submit 等调用）、`readdir`（读目录内容）、`poll`（检查文件是否有内容可读写，一般使进程睡眠直到就绪，参考 select 和 poll 系统调用）、`ioctl`（被 ioctl 系统调用调用）、`mmap`（被 mmap 调用）、`open`（创建新文件对象并链接到相应索引节点对象）、`flush`（被 close 调用，把文件内容写回磁盘）、`release`（对打开文件的最后引用关闭时释放文件）、`fsync`（被 fsync 调用）、`fasync`（启用异步读写时被 fcntl 调用）、`lock`（fcntl 的 F_GETLK/F_SETLK/F_SETLKW 命令调用）。

课件 56 页 Review Questions：当前发行版安装时的缺省文件系统是哪个；从 Linux 系统角度有哪些类型的文件；inode 是什么；VFS 的作用、定义了哪些结构。

## 3. 文件系统注册、安装（7.3）

课件 59–72 页。

**文件系统（类型）的注册**：Linux 支持的文件系统必须注册后才能使用，不再使用时注销。注册有两种方式：系统引导时在 VFS 中注册（`/etc/fstab`），系统关闭时注销；或作为可装卸模块，在安装时注册、模块卸载时注销。注册由 VFS 中的注册链表管理：每种注册的文件系统登记在 `file_system_type` 结构中，这些结构组成注册链表（课件版本：表头为全局变量 `file_system`）。

`file_system_type` 字段：`name`（类型名如 "ext2"、"vfat"）、`fs_flags`（mount 参数）、`get_sb`（mount 时被调用以取得该文件系统超级块）、`kill_sb`（umount 时调用）、`owner`（VFS 内部使用，一般初始化为 THIS_MODULE）、`next`（链表后续指针，初始化 NULL）、`fs_supers`（该文件系统超级块的双向链表）。EXT2 的实例：

```c
static struct file_system_type ext2_fs_type = {
    .owner    = THIS_MODULE,
    .name     = "ext2",
    .get_sb   = ext2_get_sb,
    .kill_sb  = kill_block_super,
    .fs_flags = FS_REQUIRES_DEV,
};
```

注册通过内核的文件系统初始化函数实现：`init_ext2_fs()`、`init_minix_fs()`、`init_msdos_fs()`、`init_proc_fs()`、`init_sysv_fs()` 等——在初始化函数中把注册结构体作为参数调用内核注册函数 `register_filesystem()`。

**文件系统（分区）的安装**：要使用磁盘文件系统必须安装到系统中；要安装的文件系统必须已存在于外存磁盘上，每个文件系统占用一个独立磁盘分区并有各自的树型层次结构。由于 ext2/ext3/ext4 是标准文件系统，系统把它的磁盘分区作为根文件系统；其他文件系统安装在根文件系统下的某个目录，成为系统树型结构中的一个分支；用于安装其它文件系统的目录称为安装点或安装目录。安装命令：

```bash
mount -t vfat /dev/hda5 /mnt/win
```

内核对应的系统调用是 `sys_mount()`：根据文件系统类型得到相应 `file_system_type` 对象，再取得该分区的超级块对象。已安装的文件系统用 `vfsmount` 结构（`include/linux/mount.h`）描述，关键字段：`mnt_parent`（所挂载到的文件系统）、`mnt_mountpoint`（挂载点的 dentry）、`mnt_root`（被挂载树的根）、`mnt_sb`（超级块指针）、`mnt_devname`（设备名如 `/dev/dsk/hda1`）、`mnt_count`、`mnt_flags` 等。

## 4. 文件管理和操作（7.4）

课件 77–86 页。对系统打开的文件从两方面管理：系统通过系统打开文件表统一管理；进程通过私有数据结构管理。文件打开后 VFS 提供面向文件操作的统一接口。

**系统打开文件表**：内核把所有进程打开的文件集中管理，组成"系统打开文件表"——双向链表，每个表项是一个 file 结构；进程打开一个文件就建立一个 file 结构加入链表（课件版本：全局变量 `first_file` 指向表头）。

**进程的文件管理**：一个进程打开的所有文件由两个私有结构管理——

- `fs_struct`：记录进程所在文件系统的根目录和当前目录（`root`、`pwd` 为 inode 指针，另有共享计数 `count`、掩码 `umask`）。
- `files_struct`：包含进程的打开文件表（课件版本 `NR_OPEN` 为 256；`fd[]` 数组每个元素是指向 file 结构的指针）。

![课件进程文件的管理：task_struct、fs_struct、files_struct 与系统打开文件表](OS/pictures/L7%20Linux%E6%96%87%E4%BB%B6%E7%B3%BB%E7%BB%9F/%E5%AD%A3%E8%80%81%E5%B8%88-p076.png)

**文件描述符**：`fd[]` 数组的下标。进程用文件名打开文件，之后对文件的识别不再用文件名而直接用文件描述符。系统启动时 0、1、2 由系统分配：0 标准输入、1 标准输出、2 标准错误输出。进程 `fork()` 创建子进程后，子进程共享父进程的打开文件表——父子进程打开文件表中下标相同的两个元素指向同一个 file 结构，file 的 `f_count` 增 1。一个文件可被某进程多次打开：每次都分配一个 file 结构、占用 `fd[]` 一项、得到一个文件描述符，但各 file 结构中的 `f_inode` 都指向同一个 inode。

**文件的 open() 操作**：`open()` 系统调用的内核函数是 `sys_open()`（第一个参数是路径名，第二个是访问标志）：

1. 调用 `getname()` 从进程地址空间读入文件路径名。
2. 用 `get_unused_fd()` 在 `current->files->fd` 指向的文件对象指针数组中找一个未使用的文件描述符，存入局部变量 fd。
3. 调用 `filp_open()`，分两步：第一步 `open_namei()` 找到目标节点（文件或目录）对应的 dentry 对象（相应 inode 对象此时也应在物理内存中）；第二步 `dentry_open()` 申请一个 file 对象空间并初始化（其中一步使 `f_dentry` 指向已获得的 dentry 对象）。
4. 调用 `fd_install()` 把文件对象装入当前进程的打开文件表：`current->files->fd[fd] = file`，然后返回文件号 fd。

**文件目录查找**：最重要的步骤由 `open_namei()` 完成：先确定从哪一个 dentry 对象出发做路径解析（绝对路径/相对路径从 `current` 得到相应的 dentry）；再调用 `path_walk()`（由 `link_path_walk()` 实现）循环解析，每一循环得到对应一个子路径的 dentry 对象：

1. 子路径是 `.`（当前目录）→ 直接进入下一次循环。
2. 子路径是 `..`（父目录）→ 做 `follow_dotdot` 动作，把 dentry 等对象信息更新为父目录中的数据。
3. 调用 `cache_lookup()` 查子路径对应的 dentry 是否已在 dentry cache（内存）中，有则返回。
4. 否则到磁盘上找：先申请 dentry 对象空间存放待查信息，再调用 `real_lookup()`，它调用父目录 inode 对象的 `i_op->lookup()` 方法——该方法特定于文件系统（ext2 是 `ext2_lookup()`）：先从磁盘读入 dentry 对象信息（含对应 inode 号），再查 inode cache，不在则申请 inode 对象空间并从磁盘读入，最后让 dentry 的 `d_inode` 成员指向该 inode 对象。
5. 找到子路径 dentry 后还有两种情况：该 dentry 是安装点——推进到所安装设备的根节点；该 dentry 是连接（link）——推进到连接目标。

## 5. 文件系统实例：ext2（7.5）

课件 91–104 页。

**ext2 的特性**：绝大多数数据结构和系统调用与经典 UNIX 一致；能管理海量存储介质，支持多达 4TB 的分区；支持长文件名（最多 255 字符，可扩展到 1012 字符）；允许通过文件属性改变内核行为，目录下的文件继承目录的属性；支持文件系统数据"即时同步"——内存数据一旦改变立即更新硬盘使之一致；实现符号连接方式，连接文件只需存放 inode 的空间；允许用户定制文件系统数据单元（block）大小：1024、2048 或 4096 字节；使用专用文件记录文件系统的状态和错误信息，供下次启动时决定是否需要检查文件系统。

**磁盘上的物理布局**：ext2 分区的第一个磁盘块用于引导，其余部分分成组（块组），所有组大小相同、顺序存放，由组序号可确定组在磁盘上的位置。每个块的组构成：(1) 文件系统的超级块；(2) 所有组的描述符；(3) 数据块的位图；(4) inode 位图；(5) inode 表；(6) 数据块。

![课件 ext2 体系结构](OS/pictures/L7%20Linux%E6%96%87%E4%BB%B6%E7%B3%BB%E7%BB%9F/%E5%AD%A3%E8%80%81%E5%B8%88-p085.png)

**超级块（super block）**：描述 ext2 文件系统整体信息——目录和文件的静态分布、各种组成结构的尺寸和数量等，对文件系统维护至关重要。超级块位于每个块组的最前面，每个块组中超级块内容相同；系统运行期间把超级块复制到内存缓冲区，只把块组 0 的超级块读入内存，其它块组的作为备份。`ext2_super_block` 关键字段：`s_inodes_count`（inode 总数）、`s_blocks_count`（块总数）、`s_free_blocks_count`/`s_free_inodes_count`（空闲块/空闲 inode 总数）、`s_first_data_block`（第一个数据块）、`s_log_block_size`（块大小）、`s_blocks_per_group`/`s_inodes_per_group`（每组块数/inode 数）、`s_mtime`（安装时间）、`s_wtime`（写时间）、`s_mnt_count`/`s_max_mnt_count`（安装次数/最大安装次数）、`s_magic`（文件系统标识，0x38–0x39）。

**组描述符（group descriptor）**：描述一个块组的有关信息，内核用 `ext2_group_desc`：`bg_block_bitmap`（本组数据块位图所在块号）、`bg_inode_bitmap`（inode 位图所在块号）、`bg_inode_table`（inode 表起始块号）、`bg_free_blocks_count`/`bg_free_inodes_count`（空闲块/空闲 inode 数）、`bg_used_dirs_count`（目录数）。

**inode 索引节点**：ext2 的 inode 大小为 128B，在 inode 表中依次存放；inode 表由连续块组成，第一个块的块号存放在组描述符的 `bg_inode_table` 字段。1024 字节的块可包含 8 个 inode，4096 字节的块可包含 32 个；inode 表占用块数 = 组中 inode 总数（超级块 `s_inodes_per_group`）÷ 每块 inode 数。

`ext2_inode` 关键字段：`i_mode`（文件类型和访问权限）、`i_uid`/`i_gid`（用户/组 ID）、`i_size`（文件大小）、`i_atime`/`i_ctime`/`i_mtime`（访问/创建/修改时间）、`i_blocks`（分配的磁盘块数）、`i_block[EXT2_N_BLOCKS]`（指向磁盘块的指针）。

![课件 inode：i_mode 文件类型与 i_block](OS/pictures/L7%20Linux%E6%96%87%E4%BB%B6%E7%B3%BB%E7%BB%9F/%E5%AD%A3%E8%80%81%E5%B8%88-p094.png)

- `i_mode` 的文件类型：0 未知、1 普通文件、2 目录、3 字符设备、4 块设备、5 命名管道、6 套接字、7 符号链接。
- `i_block[EXT2_N_BLOCKS]` 放文件数据所在磁盘块编号，`EXT2_N_BLOCKS` 默认 15。不同类型文件含义不同：设备文件用 `ext2_inode` 就足以包含所有信息，不需要另外的数据块；目录的数据块包含属于这个目录的文件信息，数据项是 `ext2_dir_entry_2` 结构，各项依次放置；普通文件的 `i_block[]` 前 12 项可看成一级指针，直接存放文件数据所在磁盘块号，第 13 项是二级指针（一级索引），第 14、15 项分别是三级、四级指针（二级、三级索引）——即第 11 章的 12 直接块 + 一、二、三级间接。

![课件多级索引：小文件访问效率高，同时支持大文件](OS/pictures/L7%20Linux%E6%96%87%E4%BB%B6%E7%B3%BB%E7%BB%9F/%E5%AD%A3%E8%80%81%E5%B8%88-p096.png)

课件作业：分析 open 系统调用代码（教材 P.608–611、P.592–600）。

## 6. 自测、术语与来源索引（Review）

1. Linux 把文件名和文件控制信息分开，分别放在什么结构里？目录项里有什么？
2. 目录的 r、w、x 权限分别允许什么？没有 x 会怎样？
3. VFS 四种数据对象各自对应什么？哪个对象不对应磁盘结构、随 open/close 生灭？
4. `mount -t vfat /dev/hda5 /mnt/win` 之后的内核动作链是什么？
5. open() 四步各做什么？路径解析遇到 `.`、`..`、安装点、链接分别怎么处理？
6. ext2 块组由哪六部分组成？为什么每个块组都有超级块？

> [!success]- 参考答案
> 1. 控制信息单独组成 inode（索引节点），每个文件一个、编号唯一；目录项主要由文件名和 inode 号组成（`ext2_dir_entry_2`：inode、rec_len、name_len、file_type、name）。
> 2. 目录 r 允许 `ls` 列内容；w 允许建新文件、删子目录和文件；x 允许搜索目录（cd 进入、`ls -l` 也需要它）。没有 x 就不能用 `ls -l` 列内容或 cd 进该目录。
> 3. superblock 对应文件系统超级块/控制块；inode object 对应 FCB；dentry object 是路径组成部分；file object 存打开文件与进程关联信息，不对应磁盘结构，open 创建、close 销毁。
> 4. `sys_mount()` → 按类型找到 `file_system_type`（`get_sb`）→ 取得该分区超级块 → 建立 VFS 超级块与 vfsmount 结构，挂到 `/mnt/win` 安装点。
> 5. getname 读路径名；get_unused_fd 找空闲描述符；filp_open（open_namei 找 dentry + dentry_open 建 file 对象）；fd_install 装入 `fd[]` 并返回 fd。`.` 跳过；`..` follow_dotdot 更新父目录；cache 命中直接返回；否则 real_lookup 调父目录 `i_op->lookup()`（ext2_lookup）从磁盘读入；安装点推进到所装设备根节点；链接推进到连接目标。
> 6. 超级块、组描述符、块位图、inode 位图、inode 表、数据块；每块组都放超级块是为了冗余备份，运行时只需读块组 0 的。

### 术语

| 中文 | English / 缩写 |
| --- | --- |
| 索引节点 | inode (index node) |
| 目录项 | Directory entry (dentry) |
| 安装点 | Mount point |
| 虚拟文件系统转换 | Virtual Filesystem Switch, VFS |
| 超级块对象／索引节点对象／目录项对象／文件对象 | superblock / inode object / dentry object / file object |
| 硬链接／软链接 | Hard link / Soft (symbolic) link |
| 目录项缓存／索引节点缓存 | dentry cache / inode cache |
| 文件系统类型注册 | file_system_type / register_filesystem() |
| 系统打开文件表 | System-wide open file table |
| 文件描述符 | File descriptor (fd) |
| 根目录／当前目录 | root / pwd |
| 路径解析 | path_walk / link_path_walk |
| 块组 | Block group |
| 组描述符 | Group descriptor (ext2_group_desc) |
| 块位图／inode 位图 | Block bitmap / inode bitmap |
| inode 表 | inode table |

### 来源索引

| 课件页码（页脚编号） | 主题 | 本文 |
| --- | --- | --- |
| 4–15 | 目录结构、mount、文件类型、权限、/proc | §1 |
| 17–28 | VFS 定义、四对象、超级块与 super_operations | §2 |
| 29–48 | VFS inode、inode_operations、dentry、缓存 | §2 |
| 50–56 | file 对象、file_operations、复习题 | §2 |
| 59–72 | 注册（file_system_type）、安装（mount/vfsmount） | §3 |
| 77–86 | 系统打开文件表、fd、open() 与路径解析 | §4 |
| 91–104 | ext2 特性、块组布局、超级块、组描述符、inode | §5 |
| 121 | 作业（open 代码分析） | §5 |
