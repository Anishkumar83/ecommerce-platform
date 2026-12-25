package com.ecommerce.platform.workflow.engine.retry;

import lombok.extern.slf4j.Slf4j;

/**
 * Standard Thread.sleep implementation of BackoffDelayer.
 */
@Slf4j
public class ThreadSleepBackoffDelayer implements BackoffDelayer {

    @Override
    public void delay(long delayMs) throws InterruptedException {
        if (delayMs > 0) {
            log.debug("BackoffDelayer pausing execution for {} ms", delayMs);
            Thread.sleep(delayMs);
        }
    }
}
