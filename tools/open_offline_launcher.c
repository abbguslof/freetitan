/*
 * ARM hard-float helper for the TV's browser-control message queue.
 *
 * Build as a shared object and run it through LD_PRELOAD on a harmless host
 * binary. The constructor sends BTCTL_CMD_OPEN_OFFLINELAUNCHER (0x74) as a
 * 7668-byte, zero-filled message to /brctl_mq. This forces the local offline
 * launcher without a network block or Pi-hole.
 */

typedef int mqd_t;

extern mqd_t mq_open(const char *name, int flags, ...);
extern int mq_send(mqd_t queue, const char *message, unsigned int length, unsigned int priority);
extern int mq_close(mqd_t queue);
extern int open(const char *path, int flags, ...);
extern long write(int fd, const void *buffer, unsigned long count);
extern int close(int fd);
extern unsigned int sleep(unsigned int seconds);

#define O_WRONLY 1
#define O_CREAT 0100
#define O_TRUNC 01000
#define MESSAGE_SIZE 7668
#define CMD_OPEN_OFFLINE_LAUNCHER 0x74

static void log_line(const char *text, unsigned int length) {
    int fd = open("/mtd_rwarea/apdat/open-offline.log", O_WRONLY | O_CREAT | O_TRUNC, 0644);
    if (fd >= 0) {
        write(fd, text, length);
        close(fd);
    }
}

__attribute__((constructor))
static void open_offline_launcher(void) {
    static char message[MESSAGE_SIZE];
    unsigned int i;
    int attempt;

    for (i = 0; i < MESSAGE_SIZE; ++i) {
        message[i] = 0;
    }
    *(int *)message = CMD_OPEN_OFFLINE_LAUNCHER;

    for (attempt = 0; attempt < 6; ++attempt) {
        mqd_t queue = mq_open("/brctl_mq", O_WRONLY);
        if (queue != (mqd_t)-1) {
            int result = mq_send(queue, message, MESSAGE_SIZE, 0);
            mq_close(queue);
            if (result == 0) {
                log_line("sent\n", 5);
            } else {
                log_line("send-failed\n", 12);
            }
            return;
        }
        sleep(1);
    }

    log_line("queue-not-found\n", 15);
}
