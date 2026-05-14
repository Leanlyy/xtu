package main

import (
	"fim_server/common/etcd"
	"fim_server/common/middleware"
	"flag"
	"fmt"
	"time"

	"fim_server/fim_chat/chat_api/internal/config"
	"fim_server/fim_chat/chat_api/internal/handler"
	"fim_server/fim_chat/chat_api/internal/svc"
	"fim_server/fim_chat/chat_models"

	"github.com/zeromicro/go-zero/core/conf"
	"github.com/zeromicro/go-zero/core/logx"
	"github.com/zeromicro/go-zero/rest"
)

var configFile = flag.String("f", "etc/chat.yaml", "the config file")

func main() {
	flag.Parse()

	var c config.Config
	conf.MustLoad(*configFile, &c)

	server := rest.MustNewServer(c.RestConf)
	defer server.Stop()

	ctx := svc.NewServiceContext(c)
	handler.RegisterHandlers(server, ctx)
	// 设置全局中间件
	server.Use(middleware.LogMiddleware)
	etcd.DeliveryAddress(c.Etcd, c.Name+"_api", fmt.Sprintf("%s:%d", c.Host, c.Port))

	// 定时自毁消息清理任务
	go func() {
		ticker := time.NewTicker(time.Minute)
		defer ticker.Stop()
		for range ticker.C {
			result := ctx.DB.Where("burn_duration > 0 AND NOW() - created_at > INTERVAL '1 second' * burn_duration").Delete(&chat_models.ChatModel{})
			if result.Error != nil {
				logx.Error("定时自毁消息清理失败:", result.Error)
			} else if result.RowsAffected > 0 {
				logx.Infof("定时自毁消息清理完成，删除 %d 条", result.RowsAffected)
			}
		}
	}()

	fmt.Printf("Starting server at %s:%d...\n", c.Host, c.Port)
	server.Start()
}
