package core

import (
	"fmt"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

func InitGorm(PgDataSource string) *gorm.DB {
	db, err := gorm.Open(postgres.Open(PgDataSource), &gorm.Config{})
	if err != nil {
		panic("连接PostgreSQL数据库失败, error=" + err.Error())
	} else {
		fmt.Println("连接PostgreSQL数据库成功")
	}
	return db
}
