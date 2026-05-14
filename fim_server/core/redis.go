package core

import (
	"context"
	"github.com/redis/go-redis/v9"
	"time"
)

func InitRedis(addr, pwd string, db int) (client *redis.Client) {
	client = redis.NewClient(&redis.Options{
		Addr:     addr,
		Password: pwd,
		DB:       db,
		PoolSize: 100,
	})
	ctx, cancel := context.WithTimeout(context.Background(), 500*time.Millisecond)
	defer cancel()
	_, err := client.Ping(ctx).Result()
	if err != nil {
		panic(err)
		return
	}
	return
}
