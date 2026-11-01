/*
 * Static ARM wrapper for the TV's app manager.
 *
 * The stock run.sh executes /mtd_apexe/board/com.nvt.appmgr/com.nvt.appmgr
 * with --applist=/mtd_apexe/board/data/nvt.app.ini. This wrapper replaces that
 * app list with the writable FreeTitan manifest and execs the real binary.
 * It is a static ELF with no interpreter, so it keeps the appmgr_exec_t
 * entrypoint and does not need a shell.
 *
 * Build (host):
 *   clang --target=armv7-linux-gnueabihf -march=armv7-a -mfloat-abi=hard \
 *     -mfpu=neon -nostdlib -static -no-pie -fuse-ld=lld -O2 \
 *     -o appmgr-wrapper tools/appmgr_wrapper.S
 */

.syntax unified
.arm
.section .text
.global _start
.type _start, %function
_start:
    ldr r0, real_path_ptr      @ execve(path, ...)
    ldr r1, new_argv_ptr       @ argv
    ldr r3, [sp]               @ argc
    add r4, sp, #8             @ skip argc + argv[0]
    add r4, r4, r3, lsl #2     @ &envp[0]
    mov r2, r4                 @ envp
    mov r7, #11                @ __NR_execve
    svc #0
    mov r7, #1                 @ __NR_exit
    mov r0, #127
    svc #0
.size _start, . - _start

.align 2
real_path_ptr:
    .word real_path
new_argv_ptr:
    .word new_argv

real_path:
    .asciz "/mtd_apexe/board/com.nvt.appmgr/com.nvt.appmgr.real"

.align 2
new_argv:
    .word arg0
    .word applist_arg
    .word 0

arg0:
    .asciz "com.nvt.appmgr"
applist_arg:
    .asciz "--applist=/mtd_rwarea/apdat/nvt.app.ini"
