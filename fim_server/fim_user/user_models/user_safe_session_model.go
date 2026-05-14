package user_models

import "fim_server/common/models"

// UserSafeSessionModel 保险箱会话：UserID 把 TargetType:TargetID 标记为保密会话
// 标记后默认从会话列表隐藏，需 safe_verify 通过后才能访问
type UserSafeSessionModel struct {
	models.Model
	UserID     uint   `json:"userID"`
	TargetType string `gorm:"size:8" json:"targetType"` // user / group
	TargetID   uint   `json:"targetID"`
}
