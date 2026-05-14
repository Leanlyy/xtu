package user_models

import "fim_server/common/models"

// UserInvisibleModel 隐身模式：UserID 对 InvisibleUserID 隐身
 type UserInvisibleModel struct {
	models.Model
	UserID           uint `json:"userID"`           // 隐身发起者
	InvisibleUserID  uint `json:"invisibleUserID"`  // 被隐身的目标好友
}
